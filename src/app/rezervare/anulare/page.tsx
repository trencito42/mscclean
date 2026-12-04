import type { Metadata } from "next";
import { BackIcon } from "@/components/icons";
import { CancelPanel } from "@/components/payments/CancelPanel";
import { bookingTokenSecret, verifyBookingToken } from "@/lib/booking-token";
import { formatWhenRo } from "@/lib/dates";
import { formatRon } from "@/lib/settings";
import { previewCancellation } from "@/server/payments";

export const metadata: Metadata = { title: "Anulează rezervarea | MSC Cleaning", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CancelPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const code = typeof params.cod === "string" ? params.cod : "";
  const token = typeof params.t === "string" ? params.t : "";
  const secret = bookingTokenSecret();

  const valid = Boolean(secret && code && token && verifyBookingToken(code, token, secret));
  const preview = valid ? await previewCancellation(code) : null;

  if (!preview) {
    return (
      <Shell>
        <h1 className="title">Link invalid</h1>
        <p className="lead">Nu găsim rezervarea. Verifică linkul primit la confirmare sau sună-ne.</p>
      </Shell>
    );
  }

  const { booking, paidBani, plan } = preview;

  return (
    <Shell>
      <h1 className="title">Anulezi rezervarea?</h1>
      <p className="lead">
        {booking.code}, {formatWhenRo(booking.startsAt)}.
      </p>

      {!plan.ok ? (
        <p className="lead">{plan.reason}</p>
      ) : (
        <>
          <div className="section summary">
            <div className="summary__row">
              <span>Plătit</span>
              <span>{formatRon(paidBani)}</span>
            </div>
            <div className="summary__row">
              <span>{plan.free ? "Anulare gratuită" : `Taxă de anulare (${booking.policy.lateFeePercent}%)`}</span>
              <span>{plan.feeBani > 0 ? `−${formatRon(plan.feeBani)}` : "0 lei"}</span>
            </div>
            <div className="summary__row summary__row--total">
              <span>Primești înapoi</span>
              <span>{formatRon(plan.refundBani)}</span>
            </div>
          </div>
          <p className="small muted">
            {plan.free
              ? `Anulezi cu mai mult de ${booking.policy.freeHoursBefore} ore înainte, deci fără taxă.`
              : `Mai sunt mai puțin de ${booking.policy.freeHoursBefore} ore până la curățenie, așa că reținem ${booking.policy.lateFeePercent}% din prețul ei.`}
          </p>
          <CancelPanel code={booking.code} token={token} refundBani={plan.refundBani} />
        </>
      )}
    </Shell>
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
