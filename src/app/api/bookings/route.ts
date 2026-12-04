import { randomInt } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, schema } from "@/db";
import { bookingRequestSchema, type BookingConfirmation, type BookingErrorResponse } from "@/lib/booking-request";
import { formatWhenRo } from "@/lib/dates";
import { checkoutHoldMinutes } from "@/lib/payments";
import { computeQuote, QuoteError } from "@/lib/pricing";
import { formatRon } from "@/lib/settings";
import { getSettings } from "@/lib/settings.server";
import { computeAvailability, freeTeams, zonedDay } from "@/lib/slots";
import { loadBusy, loadTeamIds } from "@/server/availability";
import { createCheckout, ensureStripeCustomer, isPgError } from "@/server/payments";
import { getStripe } from "@/server/stripe";

export const dynamic = "force-dynamic";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // fără 0/O, 1/I
const newCode = () => `MSC-${Array.from({ length: 5 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("")}`;

const fail = (status: number, body: BookingErrorResponse) => NextResponse.json(body, { status });

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail(400, { error: "Cerere invalidă." });
  }

  const parsed = bookingRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return fail(400, { error: issue.message, field: String(issue.path[0] ?? "") });
  }
  const input = parsed.data;
  const settings = await getSettings();

  // Prețul se calculează aici, din setări. Ce a văzut clientul e doar orientativ.
  let quote;
  try {
    quote = computeQuote(input, settings);
  } catch (e) {
    if (e instanceof QuoteError) return fail(400, { error: e.message });
    throw e;
  }
  if (!settings.areas.includes(input.area)) return fail(400, { error: "Nu acoperim încă zona aleasă.", field: "area" });

  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(startsAt.getTime() + quote.durationMinutes * 60_000);
  const now = new Date();
  const db = getDb();

  // Ora trebuie să fie unul dintre sloturile oferite (program, pas, timp minim până la curățenie).
  const isOfferedSlot = async (executor: Parameters<typeof loadBusy>[0]) => {
    const [teamIds, busy] = await Promise.all([
      loadTeamIds(executor, settings),
      loadBusy(executor, new Date(startsAt.getTime() - 86_400_000), new Date(endsAt.getTime() + 86_400_000), now),
    ]);
    const day = computeAvailability({
      settings,
      durationMinutes: quote.durationMinutes,
      teamIds,
      busy,
      now,
    }).find((d) => d.day === zonedDay(startsAt));
    const slot = day?.slots.find((x) => x.start === startsAt.toISOString());
    return { ok: Boolean(slot?.available), free: freeTeams(startsAt, endsAt, teamIds, busy) };
  };

  const policy = {
    freeHoursBefore: settings.cancellation.freeHoursBefore,
    lateFeePercent: settings.cancellation.lateFeePercent,
  };
  const frequency = settings.frequencies.find((f) => f.id === quote.frequencyId)!;

  /* ---------- Mod demo: fără bază de date ---------- */
  if (!db) {
    const check = await isOfferedSlot(null);
    if (!check.ok) return fail(409, { error: "Ora aleasă nu mai e liberă.", slotTaken: true });
    const confirmation: BookingConfirmation = {
      code: newCode(),
      startsAt: startsAt.toISOString(),
      totalDue: quote.totalDue,
      demo: true,
    };
    return NextResponse.json(confirmation, { status: 201 });
  }

  /* ---------- Cu bază de date ---------- */
  // Cu Stripe: rezervarea ține slotul cât e deschisă pagina de plată și se
  // confirmă din webhook. Fără Stripe: se confirmă direct, plata e „demo”.
  const stripe = getStripe();
  const paymentsEnabled = Boolean(stripe);
  const holdExpiresAt = new Date(now.getTime() + checkoutHoldMinutes(settings.schedule.holdMinutes) * 60_000);

  try {
    const result = await db.transaction(async (tx) => {
      const check = await isOfferedSlot(tx);
      if (!check.ok || check.free.length === 0) return null;
      const teamId = check.free[0];

      // Clientul e identificat după email. Nu suprascriem datele unui client
      // existent doar pe baza emailului (oricine îl poate tasta).
      const email = input.email.toLowerCase();
      const byEmail = sql`lower(${schema.users.email}) = ${email}`;
      await tx
        .insert(schema.users)
        .values({ email, name: input.name, phone: input.phone })
        .onConflictDoNothing();
      const [user] = await tx.select({ id: schema.users.id }).from(schema.users).where(byEmail).limit(1);

      const [address] = await tx
        .insert(schema.addresses)
        .values({
          userId: user.id,
          street: input.street,
          details: input.details || null,
          area: input.area,
          accessNotes: input.accessNotes || null,
        })
        .returning({ id: schema.addresses.id });

      const config = {
        serviceTypeId: input.serviceTypeId,
        hours: input.hours,
        extras: input.extras,
        frequencyId: quote.frequencyId,
        rooms: input.rooms,
        conditionId: input.conditionId,
      };

      let subscriptionId: string | null = null;
      if (frequency.intervalDays > 0) {
        const [sub] = await tx
          .insert(schema.subscriptions)
          .values({
            customerId: user.id,
            addressId: address.id,
            config,
            frequencyId: quote.frequencyId,
            paymentMode: quote.paymentMode,
            sessionsTotal: quote.paymentMode === "prepaid" ? quote.sessionsCharged : null,
            pricePerSession: quote.sessionPrice,
            discountPercent: quote.discountPercent,
          })
          .returning({ id: schema.subscriptions.id });
        subscriptionId = sub.id;
      }

      const [booking] = await tx
        .insert(schema.bookings)
        .values({
          code: newCode(),
          customerId: user.id,
          addressId: address.id,
          subscriptionId,
          sequence: subscriptionId ? 1 : null,
          teamId,
          startsAt,
          endsAt,
          config,
          priceBani: quote.sessionPrice,
          discountPercent: quote.discountPercent,
          policy,
          status: paymentsEnabled ? "pending_payment" : "confirmed",
          holdExpiresAt: paymentsEnabled ? holdExpiresAt : null,
        })
        .returning({ id: schema.bookings.id, code: schema.bookings.code });

      const created = { ...booking, userId: user.id, subscriptionId };
      if (paymentsEnabled) return created;

      await tx.insert(schema.payments).values({
        bookingId: booking.id,
        subscriptionId,
        kind: "charge",
        amountBani: quote.totalDue,
        provider: "demo",
        providerRef: booking.code,
        status: "succeeded",
      });

      return created;
    });

    if (!result) return fail(409, { error: "Ora aleasă nu mai e liberă.", slotTaken: true });

    if (!stripe) {
      const confirmation: BookingConfirmation = {
        code: result.code,
        startsAt: startsAt.toISOString(),
        totalDue: quote.totalDue,
        demo: true,
      };
      return NextResponse.json(confirmation, { status: 201 });
    }

    /* ---------- Plata cu Stripe Checkout ---------- */
    try {
      const customerId = await ensureStripeCustomer(db, stripe, result.userId);
      const service = settings.serviceTypes.find((t) => t.id === input.serviceTypeId);
      const when = formatWhenRo(startsAt);
      const checkoutUrl = await createCheckout(db, stripe, {
        booking: { id: result.id, code: result.code, holdExpiresAt, subscriptionId: result.subscriptionId },
        stripeCustomerId: customerId,
        amountBani: quote.totalDue,
        productName: `Curățenie ${service?.label ?? ""} (${result.code})`,
        productDescription:
          quote.sessionsCharged > 1
            ? `Pachet de ${quote.sessionsCharged} curățenii × ${formatRon(quote.sessionPrice)}. Prima: ${when}.`
            : `${when}, ${quote.hours} ore, echipă de ${settings.pricing.teamSize}.`,
        saveCard: frequency.intervalDays > 0 && quote.paymentMode === "per_session",
      });
      const confirmation: BookingConfirmation = {
        code: result.code,
        startsAt: startsAt.toISOString(),
        totalDue: quote.totalDue,
        demo: false,
        checkoutUrl,
      };
      return NextResponse.json(confirmation, { status: 201 });
    } catch (e) {
      console.error("Nu am putut porni plata Stripe", e);
      // Fără pagină de plată rezervarea nu se poate finaliza: eliberăm slotul.
      await db
        .update(schema.bookings)
        .set({ status: "expired", holdExpiresAt: null })
        .where(eq(schema.bookings.id, result.id))
        .catch((err) => console.error("Nu am putut elibera slotul", err));
      return fail(502, { error: "Plata nu poate fi pornită acum. Încearcă din nou peste un minut." });
    }
  } catch (e) {
    // 23P01 = exclusion constraint: altcineva a luat aceeași echipă în aceeași secundă.
    if (isPgError(e, "23P01")) return fail(409, { error: "Ora aleasă nu mai e liberă.", slotTaken: true });
    console.error("Eroare la rezervare", e);
    return fail(500, { error: "Rezervarea nu a mers. Încearcă din nou peste un minut." });
  }
}
