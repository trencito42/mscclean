import { cancellationOutcome } from "./pricing";

/**
 * Regulile de plată, fără Stripe și fără bază de date, ca să poată fi testate.
 * Banii sunt în bani (RON × 100).
 */

/**
 * Stripe cere ca o sesiune Checkout să expire la cel puțin 30 de minute după
 * creare. Slotul e ținut cel puțin cât e deschisă pagina de plată, altfel
 * clientul ar putea plăti un slot pe care l-a luat între timp altcineva.
 */
export const STRIPE_MIN_CHECKOUT_MINUTES = 31;

export function checkoutHoldMinutes(settingsHoldMinutes: number): number {
  return Math.max(settingsHoldMinutes, STRIPE_MIN_CHECKOUT_MINUTES);
}

/**
 * Până vin datele firmei lucrăm doar în mod test. O cheie live e refuzată
 * dacă nu e permisă explicit (STRIPE_ALLOW_LIVE=true).
 */
export function checkStripeKey(key: string, allowLive: boolean): "test" | "live" {
  if (/^(sk|rk)_test_/.test(key)) return "test";
  if (/^(sk|rk)_live_/.test(key)) {
    if (!allowLive) throw new Error("STRIPE_SECRET_KEY e o cheie live. Folosește o cheie sk_test_… sau setează STRIPE_ALLOW_LIVE=true.");
    return "live";
  }
  throw new Error("STRIPE_SECRET_KEY nu arată ca o cheie Stripe (sk_test_… / sk_live_…).");
}

export type BookingStatus = "pending_payment" | "confirmed" | "in_progress" | "completed" | "cancelled" | "expired";

/**
 * Ce facem când Stripe spune că rezervarea a fost plătită.
 * - pending_payment: confirmăm.
 * - expired: slotul a fost eliberat; încercăm să confirmăm, iar dacă l-a luat
 *   altcineva, rambursăm integral (decide constraint-ul din Postgres).
 * - cancelled: rambursăm integral.
 * - deja confirmată: nimic (webhook repetat).
 */
export function onPaid(status: BookingStatus): "confirm" | "try_confirm" | "refund_full" | "noop" {
  switch (status) {
    case "pending_payment":
      return "confirm";
    case "expired":
      return "try_confirm";
    case "cancelled":
      return "refund_full";
    default:
      return "noop";
  }
}

export interface CancellationInput {
  status: BookingStatus;
  startsAt: Date;
  /** Prețul ședinței anulate. */
  priceBani: number;
  /** Politica salvată pe rezervare, nu cea din setările curente. */
  policy: { freeHoursBefore: number; lateFeePercent: number };
  /** Cât s-a încasat efectiv pentru rezervare (0 dacă nu s-a plătit). */
  paidBani: number;
  /** Cât s-a rambursat deja din încasare. */
  refundedBani: number;
  now: Date;
}

export type CancellationPlan =
  | { ok: false; reason: string }
  | { ok: true; free: boolean; feeBani: number; refundBani: number; hoursLeft: number };

/**
 * Anularea unei rezervări: gratuită dacă mai sunt ≥ freeHoursBefore ore,
 * altfel se reține lateFeePercent din prețul ședinței. Rambursarea nu
 * depășește niciodată cât a rămas nerambursat din plată.
 * La pachetul prepaid se rambursează doar ședința anulată.
 */
export function planCancellation(b: CancellationInput): CancellationPlan {
  if (b.status === "cancelled") return { ok: false, reason: "Rezervarea e deja anulată." };
  if (b.status === "expired") return { ok: false, reason: "Rezervarea a expirat, nu a fost plătită." };
  if (b.status === "in_progress" || b.status === "completed") {
    return { ok: false, reason: "Curățenia a început deja și nu mai poate fi anulată." };
  }
  if (b.startsAt.getTime() <= b.now.getTime()) return { ok: false, reason: "Ora rezervării a trecut." };

  // Neplătită încă (pagina Stripe e deschisă): se anulează fără taxă.
  const base = b.status === "pending_payment" ? 0 : Math.min(b.priceBani, b.paidBani);
  const outcome = cancellationOutcome(b.startsAt, b.now, base, b.policy);
  const refundable = Math.max(0, b.paidBani - b.refundedBani);
  return {
    ok: true,
    free: outcome.free,
    feeBani: outcome.feeBani,
    refundBani: Math.min(outcome.refundBani, refundable),
    hoursLeft: outcome.hoursLeft,
  };
}

/** Statusul unui refund Stripe tradus în statusul nostru de plată. */
export function refundStatus(stripeStatus: string | null | undefined): "pending" | "succeeded" | "failed" {
  if (stripeStatus === "succeeded") return "succeeded";
  if (stripeStatus === "failed" || stripeStatus === "canceled") return "failed";
  return "pending";
}
