import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import type Stripe from "stripe";
import { getDb, schema } from "@/db";
import { onPaid, planCancellation, refundStatus, type CancellationPlan } from "@/lib/payments";
import { getStripe, siteUrl } from "./stripe";

type Db = NonNullable<ReturnType<typeof getDb>>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Executor = Db | Tx;

/* ------------------------------------------------------------------ */
/* Checkout                                                            */
/* ------------------------------------------------------------------ */

/** Clientul Stripe al utilizatorului; îl creăm la prima plată. */
export async function ensureStripeCustomer(db: Db, stripe: Stripe, userId: string): Promise<string> {
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!user) throw new Error(`Utilizator inexistent: ${userId}`);
  if (user.stripeCustomerId) return user.stripeCustomerId;
  const customer = await stripe.customers.create(
    { email: user.email, name: user.name, phone: user.phone, metadata: { userId } },
    { idempotencyKey: `customer-${userId}` },
  );
  // Dacă două cereri au creat clientul în paralel, păstrăm primul.
  await db
    .update(schema.users)
    .set({ stripeCustomerId: customer.id })
    .where(and(eq(schema.users.id, userId), sql`${schema.users.stripeCustomerId} is null`));
  const fresh = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  return fresh?.stripeCustomerId ?? customer.id;
}

export interface CheckoutBooking {
  id: string;
  code: string;
  holdExpiresAt: Date;
  subscriptionId: string | null;
}

/**
 * Creează pagina de plată Stripe pentru rezervare și înregistrează plata ca
 * „pending”. La abonamentele plătite per ședință salvăm cardul pentru
 * încasările următoare.
 */
export async function createCheckout(
  db: Db,
  stripe: Stripe,
  args: {
    booking: CheckoutBooking;
    stripeCustomerId: string;
    amountBani: number;
    productName: string;
    productDescription: string;
    saveCard: boolean;
  },
): Promise<string> {
  const { booking } = args;
  const base = siteUrl();
  const metadata = { bookingId: booking.id, bookingCode: booking.code };

  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      customer: args.stripeCustomerId,
      client_reference_id: booking.id,
      metadata,
      locale: "ro",
      expires_at: Math.floor(booking.holdExpiresAt.getTime() / 1000),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "ron",
            unit_amount: args.amountBani,
            product_data: { name: args.productName, description: args.productDescription },
          },
        },
      ],
      payment_intent_data: {
        metadata,
        description: `Rezervare ${booking.code}`,
        ...(args.saveCard ? { setup_future_usage: "off_session" as const } : {}),
      },
      success_url: `${base}/rezervare/confirmare?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/api/checkout/cancel?booking=${booking.id}`,
    },
    { idempotencyKey: `checkout-${booking.id}` },
  );
  if (!session.url) throw new Error("Stripe nu a întors URL-ul de plată.");

  await db.insert(schema.payments).values({
    bookingId: booking.id,
    subscriptionId: booking.subscriptionId,
    kind: "charge",
    amountBani: args.amountBani,
    provider: "stripe",
    providerRef: session.id,
    status: "pending",
  });
  return session.url;
}

/* ------------------------------------------------------------------ */
/* Confirmarea plății (webhook + pagina de succes)                     */
/* ------------------------------------------------------------------ */

export type FulfillResult =
  | { status: "unpaid" }
  | { status: "unknown" }
  | { status: "confirmed"; bookingId: string }
  | { status: "refunded"; bookingId: string; reason: string };

/**
 * Idempotent: e chemată de webhook și de pagina de confirmare, posibil de
 * mai multe ori pentru aceeași sesiune.
 */
export async function fulfillCheckout(session: Stripe.Checkout.Session): Promise<FulfillResult> {
  const db = getDb();
  const stripe = getStripe();
  if (!db || !stripe) return { status: "unknown" };
  if (session.payment_status !== "paid") return { status: "unpaid" };

  const bookingId = session.metadata?.bookingId;
  if (!bookingId) return { status: "unknown" };
  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;

  const decision = await db.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(schema.payments)
      .where(and(eq(schema.payments.provider, "stripe"), eq(schema.payments.providerRef, session.id)))
      .for("update");
    const [booking] = await tx.select().from(schema.bookings).where(eq(schema.bookings.id, bookingId)).for("update");
    if (!booking) return { action: "unknown" as const };

    if (payment && payment.status !== "succeeded") {
      await tx
        .update(schema.payments)
        .set({ status: "succeeded", amountBani: session.amount_total ?? payment.amountBani, providerPaymentId: paymentIntentId ?? null })
        .where(eq(schema.payments.id, payment.id));
    } else if (!payment) {
      // Rândul lipsește (ex. crearea sesiunii a reușit, insertul nu): îl refacem.
      await tx.insert(schema.payments).values({
        bookingId,
        subscriptionId: booking.subscriptionId,
        kind: "charge",
        amountBani: session.amount_total ?? 0,
        provider: "stripe",
        providerRef: session.id,
        providerPaymentId: paymentIntentId ?? null,
        status: "succeeded",
      });
    }

    const action = onPaid(booking.status);
    if (action === "confirm" || action === "try_confirm") {
      try {
        // Savepoint: dacă slotul expirat a fost luat între timp, constraint-ul
        // de suprapunere refuză și rambursăm, fără să pierdem restul tranzacției.
        await tx.transaction(async (sp) => {
          await sp
            .update(schema.bookings)
            .set({ status: "confirmed", holdExpiresAt: null })
            .where(eq(schema.bookings.id, bookingId));
        });
        return { action: "confirmed" as const, booking };
      } catch (e) {
        if (!isPgError(e, "23P01")) throw e;
        return { action: "refund" as const, booking, reason: "Slotul a fost ocupat cât plata a fost întârziată." };
      }
    }
    if (action === "refund_full") return { action: "refund" as const, booking, reason: "Rezervarea fusese anulată." };
    return { action: "confirmed" as const, booking };
  });

  if (decision.action === "unknown") return { status: "unknown" };

  if (decision.action === "refund") {
    if (paymentIntentId && session.amount_total) {
      await issueRefund(db, stripe, {
        bookingId,
        subscriptionId: decision.booking.subscriptionId,
        paymentIntentId,
        amountBani: session.amount_total,
        key: `late-${session.id}`,
        reason: decision.reason,
      });
    }
    return { status: "refunded", bookingId, reason: decision.reason };
  }

  // Abonament plătit per ședință: păstrăm cardul pentru ședințele următoare.
  if (decision.booking.subscriptionId && paymentIntentId) {
    await saveCardForSubscription(db, stripe, decision.booking.subscriptionId, paymentIntentId).catch((e) =>
      console.error("Nu am putut salva cardul pentru abonament", e),
    );
  }
  return { status: "confirmed", bookingId };
}

async function saveCardForSubscription(db: Db, stripe: Stripe, subscriptionId: string, paymentIntentId: string) {
  const sub = await db.query.subscriptions.findFirst({ where: eq(schema.subscriptions.id, subscriptionId) });
  if (!sub || sub.paymentMode !== "per_session" || sub.stripePaymentMethodId) return;
  const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
  const pm = typeof pi.payment_method === "string" ? pi.payment_method : pi.payment_method?.id;
  if (!pm) return;
  await db.update(schema.subscriptions).set({ stripePaymentMethodId: pm }).where(eq(schema.subscriptions.id, subscriptionId));
}

/** Sesiunea a expirat sau plata asincronă a eșuat: eliberăm slotul. */
export async function releaseCheckout(sessionId: string, bookingId: string | undefined): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.transaction(async (tx) => {
    await tx
      .update(schema.payments)
      .set({ status: "failed" })
      .where(
        and(
          eq(schema.payments.provider, "stripe"),
          eq(schema.payments.providerRef, sessionId),
          eq(schema.payments.status, "pending"),
        ),
      );
    if (bookingId) {
      await tx
        .update(schema.bookings)
        .set({ status: "expired", holdExpiresAt: null })
        .where(and(eq(schema.bookings.id, bookingId), eq(schema.bookings.status, "pending_payment")));
    }
  });
}

/** Clientul a apăsat „Înapoi” pe pagina Stripe: închidem sesiunea și eliberăm slotul. */
export async function abandonCheckout(bookingId: string): Promise<void> {
  const db = getDb();
  const stripe = getStripe();
  if (!db || !stripe) return;
  const rows = await db
    .select({ ref: schema.payments.providerRef })
    .from(schema.payments)
    .innerJoin(schema.bookings, eq(schema.bookings.id, schema.payments.bookingId))
    .where(
      and(
        eq(schema.payments.bookingId, bookingId),
        eq(schema.payments.provider, "stripe"),
        eq(schema.payments.status, "pending"),
        eq(schema.payments.kind, "charge"),
        eq(schema.bookings.status, "pending_payment"),
      ),
    );
  for (const { ref } of rows) {
    try {
      const session = await stripe.checkout.sessions.expire(ref);
      if (session.status === "expired") await releaseCheckout(ref, bookingId);
    } catch (e) {
      // Sesiunea poate fi deja plătită sau expirată; webhook-ul decide.
      console.warn("Nu am putut închide sesiunea Checkout", ref, e);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Rambursări                                                          */
/* ------------------------------------------------------------------ */

async function issueRefund(
  db: Db,
  stripe: Stripe | null,
  args: {
    bookingId: string;
    subscriptionId: string | null;
    paymentIntentId: string | null;
    amountBani: number;
    key: string;
    reason: string;
    provider?: "stripe" | "demo";
  },
): Promise<"pending" | "succeeded" | "failed"> {
  const provider = args.provider ?? "stripe";
  const inserted = await db
    .insert(schema.payments)
    .values({
      bookingId: args.bookingId,
      subscriptionId: args.subscriptionId,
      kind: "refund",
      amountBani: args.amountBani,
      provider,
      providerRef: args.key,
      status: provider === "demo" ? "succeeded" : "pending",
    })
    .onConflictDoNothing()
    .returning({ id: schema.payments.id });

  if (provider === "demo") return "succeeded";

  const [row] = inserted.length
    ? inserted
    : await db
        .select({ id: schema.payments.id })
        .from(schema.payments)
        .where(and(eq(schema.payments.provider, "stripe"), eq(schema.payments.providerRef, args.key)));

  if (!stripe || !args.paymentIntentId) {
    await db.update(schema.payments).set({ status: "failed" }).where(eq(schema.payments.id, row.id));
    return "failed";
  }
  try {
    const refund = await stripe.refunds.create(
      {
        payment_intent: args.paymentIntentId,
        amount: args.amountBani,
        reason: "requested_by_customer",
        metadata: { bookingId: args.bookingId, note: args.reason.slice(0, 450) },
      },
      { idempotencyKey: args.key },
    );
    const status = refundStatus(refund.status);
    await db
      .update(schema.payments)
      .set({ providerPaymentId: refund.id, status })
      .where(eq(schema.payments.id, row.id));
    return status;
  } catch (e) {
    console.error("Refund Stripe eșuat", args.key, e);
    await db.update(schema.payments).set({ status: "failed" }).where(eq(schema.payments.id, row.id));
    return "failed";
  }
}

/** Webhook refund.updated / refund.failed. */
export async function applyRefundUpdate(refund: Stripe.Refund): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db
    .update(schema.payments)
    .set({ status: refundStatus(refund.status) })
    .where(and(eq(schema.payments.provider, "stripe"), eq(schema.payments.providerPaymentId, refund.id)));
}

/* ------------------------------------------------------------------ */
/* Anulare                                                             */
/* ------------------------------------------------------------------ */

export type CancelResult =
  | { ok: false; status: number; error: string }
  | {
      ok: true;
      code: string;
      free: boolean;
      feeBani: number;
      refundBani: number;
      refundStatus: "none" | "pending" | "succeeded" | "failed";
    };

async function loadForCancel(db: Executor, code: string, lock: boolean) {
  const q = db.select().from(schema.bookings).where(eq(schema.bookings.code, code));
  const [booking] = lock ? await q.for("update") : await q;
  if (!booking) return null;
  const pays = await db
    .select()
    .from(schema.payments)
    .where(and(eq(schema.payments.bookingId, booking.id), inArray(schema.payments.status, ["succeeded", "pending"])));
  const charges = pays.filter((p) => p.kind === "charge" && p.status === "succeeded");
  const paidBani = charges.reduce((s, p) => s + p.amountBani, 0);
  const refundedBani = pays.filter((p) => p.kind === "refund").reduce((s, p) => s + p.amountBani, 0);
  return { booking, charge: charges[0] ?? null, paidBani, refundedBani };
}

/** Ce s-ar întâmpla dacă clientul anulează acum (pentru ecranul de anulare). */
export async function previewCancellation(code: string, now = new Date()) {
  const db = getDb();
  if (!db) return null;
  const data = await loadForCancel(db, code, false);
  if (!data) return null;
  const plan: CancellationPlan = planCancellation({ ...data.booking, ...data, now });
  return { booking: data.booking, paidBani: data.paidBani, plan };
}

/**
 * Anulează rezervarea și rambursează automat după politica salvată pe ea:
 * gratuit cu ≥ freeHoursBefore ore înainte, altfel se reține lateFeePercent.
 */
export async function cancelBooking(code: string, now = new Date()): Promise<CancelResult> {
  const db = getDb();
  if (!db) return { ok: false, status: 503, error: "Anularea online nu e disponibilă în modul demo." };

  const result = await db.transaction(async (tx) => {
    const data = await loadForCancel(tx, code, true);
    if (!data) return { ok: false as const, status: 404, error: "Rezervarea nu există." };
    const plan = planCancellation({ ...data.booking, ...data, now });
    if (!plan.ok) return { ok: false as const, status: 409, error: plan.reason };

    await tx
      .update(schema.bookings)
      .set({ status: "cancelled", cancelledAt: now, cancellationFeeBani: plan.feeBani, holdExpiresAt: null })
      .where(eq(schema.bookings.id, data.booking.id));
    // Sesiune Checkout încă deschisă: n-o mai lăsăm să încaseze.
    const pendingSessions = await tx
      .select({ ref: schema.payments.providerRef })
      .from(schema.payments)
      .where(
        and(
          eq(schema.payments.bookingId, data.booking.id),
          eq(schema.payments.provider, "stripe"),
          eq(schema.payments.kind, "charge"),
          eq(schema.payments.status, "pending"),
        ),
      );
    return { ok: true as const, plan, data, pendingSessions: pendingSessions.map((p) => p.ref) };
  });

  if (!result.ok) return result;
  const { plan, data } = result;
  const stripe = getStripe();

  for (const ref of result.pendingSessions) {
    // Dacă totuși se plătește între timp, fulfillCheckout vede „cancelled” și rambursează integral.
    await stripe?.checkout.sessions.expire(ref).then(
      () => releaseCheckout(ref, undefined),
      (e: unknown) => console.warn("Nu am putut închide sesiunea Checkout", ref, e),
    );
  }

  let status: "none" | "pending" | "succeeded" | "failed" = "none";
  if (plan.refundBani > 0 && data.charge) {
    status = await issueRefund(db, stripe, {
      bookingId: data.booking.id,
      subscriptionId: data.booking.subscriptionId,
      paymentIntentId: data.charge.providerPaymentId,
      amountBani: plan.refundBani,
      key: `cancel-${data.booking.id}`,
      reason: plan.free ? "Anulare gratuită" : `Anulare târzie, reținut ${data.booking.policy.lateFeePercent}%`,
      provider: data.charge.provider === "demo" ? "demo" : "stripe",
    });
  }

  return {
    ok: true,
    code: data.booking.code,
    free: plan.free,
    feeBani: plan.feeBani,
    refundBani: plan.refundBani,
    refundStatus: status,
  };
}

export function isPgError(e: unknown, code: string): boolean {
  let cur: unknown = e;
  for (let i = 0; i < 3 && cur; i++) {
    if (typeof cur === "object" && cur !== null && "code" in cur && (cur as { code: unknown }).code === code) return true;
    cur = (cur as { cause?: unknown }).cause;
  }
  return false;
}
