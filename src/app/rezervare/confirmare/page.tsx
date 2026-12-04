import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { StatusActions, StatusCard } from "@/components/site/StatusCard";
import { bookingTokenSecret, signBookingToken } from "@/lib/booking-token";
import { formatWhenRo } from "@/lib/dates";
import { formatRon } from "@/lib/settings";
import { fulfillCheckout, type FulfillResult } from "@/server/payments";
import { getStripe } from "@/server/stripe";

export const metadata: Metadata = { title: "Confirmare rezervare | MSC Cleaning", robots: { index: false } };
export const dynamic = "force-dynamic";

/** success_url din Stripe Checkout. Confirmă și aici, nu doar din webhook (idempotent). */
export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const sessionId = typeof params.session_id === "string" ? params.session_id : "";
  const stripe = getStripe();
  const db = getDb();

  let result: FulfillResult = { status: "unknown" };
  let amountBani = 0;
  if (stripe && db && /^cs_(test|live)_\w+$/.test(sessionId)) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      amountBani = session.amount_total ?? 0;
      result = await fulfillCheckout(session);
    } catch (e) {
      console.error("Confirmare Stripe eșuată", sessionId, e);
    }
  }

  const booking =
    db && "bookingId" in result
      ? await db.query.bookings.findFirst({ where: eq(schema.bookings.id, result.bookingId) })
      : undefined;

  if (result.status === "unpaid") {
    return (
      <StatusCard
        tone="pending"
        title="Plata se procesează"
        lead="Banca încă procesează plata. Rezervarea se confirmă automat imediat ce plata trece; reîncarcă pagina în câteva minute."
      />
    );
  }

  if (result.status === "refunded" && booking) {
    return (
      <StatusCard
        tone="warning"
        title="Plata a fost returnată"
        lead={`${result.reason} Ți-am returnat integral ${formatRon(amountBani)}; banii apar pe card în 5–10 zile lucrătoare.`}
      >
        <StatusActions>
          <a className="b4-button b4-button--primary b4-button--lg" href="/rezervare">
            Alege altă oră
          </a>
        </StatusActions>
      </StatusCard>
    );
  }

  if (result.status !== "confirmed" || !booking) {
    return (
      <StatusCard
        tone="warning"
        title="Nu găsim plata"
        lead="Dacă ai plătit, rezervarea se confirmă automat în câteva minute. Dacă nu, poți încerca din nou."
      >
        <StatusActions>
          <a className="b4-button b4-button--primary b4-button--lg" href="/rezervare">
            Înapoi la rezervare
          </a>
        </StatusActions>
      </StatusCard>
    );
  }

  const secret = bookingTokenSecret();
  const manageHref = secret
    ? `/rezervare/anulare?cod=${encodeURIComponent(booking.code)}&t=${signBookingToken(booking.code, secret)}`
    : null;

  return (
    <StatusCard tone="success" title="Rezervarea e confirmată" lead={<>Venim {formatWhenRo(booking.startsAt)}.</>}>
      <span className="code" aria-label={`Codul rezervării: ${booking.code}`}>
        {booking.code}
      </span>
      <div className="section summary">
        <div className="summary__row">
          <span>Plătit</span>
          <span>{formatRon(amountBani)}</span>
        </div>
        <div className="summary__row">
          <span>Anulare gratuită până cu</span>
          <span>{booking.policy.freeHoursBefore} h înainte</span>
        </div>
        <div className="summary__row">
          <span>După aceea se reține</span>
          <span>{booking.policy.lateFeePercent}%</span>
        </div>
      </div>
      {manageHref && (
        <p className="note">
          Salvează linkul „Gestionează rezervarea” (de exemplu, în favorite): de acolo poți anula.
        </p>
      )}
      <StatusActions>
        <a className="b4-button b4-button--secondary b4-button--lg" href="/">
          Înapoi la pagina principală
        </a>
        {manageHref && (
          <a className="b4-button b4-button--ghost b4-button--lg" href={manageHref}>
            Gestionează rezervarea
          </a>
        )}
      </StatusActions>
    </StatusCard>
  );
}
