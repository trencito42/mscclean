import type { Metadata } from "next";
import { CancelPanel } from "@/components/payments/CancelPanel";
import { StatusActions, StatusCard } from "@/components/site/StatusCard";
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
      <StatusCard
        tone="warning"
        title="Link invalid"
        lead="Nu găsim rezervarea. Verifică linkul primit la confirmare sau contactează-ne."
      >
        <StatusActions>
          <a className="b4-button b4-button--secondary b4-button--lg" href="/">
            Înapoi la pagina principală
          </a>
        </StatusActions>
      </StatusCard>
    );
  }

  const { booking, paidBani, plan } = preview;

  return (
    <StatusCard
      title={plan.ok ? "Anulezi rezervarea?" : "Rezervarea nu mai poate fi anulată"}
      lead={<>Curățenia {formatWhenRo(booking.startsAt)}.</>}
    >
      <span className="code" aria-label={`Codul rezervării: ${booking.code}`}>
        {booking.code}
      </span>
      {!plan.ok ? (
        <>
          <p className="note">{plan.reason}</p>
          <StatusActions>
            <a className="b4-button b4-button--secondary b4-button--lg" href="/">
              Înapoi la pagina principală
            </a>
          </StatusActions>
        </>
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
          <p className="note">
            {plan.free
              ? `Anulezi cu mai mult de ${booking.policy.freeHoursBefore} ore înainte, deci fără taxă.`
              : `Mai sunt mai puțin de ${booking.policy.freeHoursBefore} ore până la curățenie, așa că reținem ${booking.policy.lateFeePercent}% din prețul ei.`}
          </p>
          <CancelPanel code={booking.code} token={token} refundBani={plan.refundBani} />
        </>
      )}
    </StatusCard>
  );
}
