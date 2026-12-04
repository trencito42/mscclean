import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { BackIcon, CheckIcon } from "@/components/icons";
import { NavButton } from "@/components/payments/NavButton";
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
      <Shell>
        <h1 className="title">Plata se procesează</h1>
        <p className="lead">
          Banca încă procesează plata. Rezervarea se confirmă automat imediat ce plata trece; poți reîncărca pagina în
          câteva minute.
        </p>
      </Shell>
    );
  }

  if (result.status === "refunded" && booking) {
    return (
      <Shell>
        <h1 className="title">Plata a fost returnată</h1>
        <p className="lead">
          {result.reason} Ți-am returnat integral {formatRon(amountBani)}; banii apar pe card în 5–10 zile lucrătoare.
        </p>
        <div className="section">
          <NavButton href="/rezervare" variant="primary">
            Alege altă oră
          </NavButton>
        </div>
      </Shell>
    );
  }

  if (result.status !== "confirmed" || !booking) {
    return (
      <Shell>
        <h1 className="title">Nu găsim plata</h1>
        <p className="lead">
          Dacă ai plătit, rezervarea se confirmă automat în câteva minute. Dacă nu, poți încerca din nou.
        </p>
        <div className="section">
          <NavButton href="/rezervare" variant="primary">
            Înapoi la rezervare
          </NavButton>
        </div>
      </Shell>
    );
  }

  const secret = bookingTokenSecret();
  const manageHref = secret
    ? `/rezervare/anulare?cod=${encodeURIComponent(booking.code)}&t=${signBookingToken(booking.code, secret)}`
    : null;

  return (
    <div className="shell done">
      <div className="done__icon">
        <CheckIcon width={32} height={32} />
      </div>
      <h1 className="title">Rezervarea e confirmată</h1>
      <p className="lead">Venim {formatWhenRo(booking.startsAt)}.</p>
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
        <p className="small muted">
          Păstrează acest link ca să poți anula: <a href={manageHref}>gestionează rezervarea</a>.
        </p>
      )}
      <div className="section">
        <NavButton href="/">Înapoi la pagina principală</NavButton>
      </div>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="topbar">
        <a className="back-link" href="/">
          <BackIcon />
          Acasă
        </a>
      </header>
      <div style={{ marginTop: "var(--b4-space-6)" }}>{children}</div>
    </div>
  );
}
