import { describe, expect, it } from "vitest";
import { signBookingToken, verifyBookingToken } from "./booking-token";
import {
  checkoutHoldMinutes,
  checkStripeKey,
  onPaid,
  planCancellation,
  refundStatus,
  type CancellationInput,
} from "./payments";
import { DEFAULT_SETTINGS } from "./settings";

const H = 3_600_000;
const now = new Date("2026-12-07T09:00:00Z");
const policy = DEFAULT_SETTINGS.cancellation; // 24h, 15%

const confirmed = (hoursBefore: number, extra: Partial<CancellationInput> = {}): CancellationInput => ({
  status: "confirmed",
  startsAt: new Date(now.getTime() + hoursBefore * H),
  priceBani: 540_00,
  policy,
  paidBani: 540_00,
  refundedBani: 0,
  now,
  ...extra,
});

describe("checkoutHoldMinutes", () => {
  it("ține slotul cel puțin 31 de minute (minimul Stripe + marjă)", () => {
    expect(checkoutHoldMinutes(15)).toBe(31);
    expect(checkoutHoldMinutes(45)).toBe(45);
  });
});

describe("checkStripeKey", () => {
  it("acceptă cheile de test", () => {
    expect(checkStripeKey("sk_test_abc", false)).toBe("test");
    expect(checkStripeKey("rk_test_abc", false)).toBe("test");
  });
  it("refuză cheile live fără permisiune explicită", () => {
    expect(() => checkStripeKey("sk_live_abc", false)).toThrow(/live/);
    expect(checkStripeKey("sk_live_abc", true)).toBe("live");
  });
  it("refuză ce nu e cheie Stripe (ex. cheia publică)", () => {
    expect(() => checkStripeKey("pk_test_abc", false)).toThrow();
  });
});

describe("onPaid", () => {
  it("decide ce facem la plata confirmată", () => {
    expect(onPaid("pending_payment")).toBe("confirm");
    expect(onPaid("expired")).toBe("try_confirm");
    expect(onPaid("cancelled")).toBe("refund_full");
    expect(onPaid("confirmed")).toBe("noop");
  });
});

describe("planCancellation", () => {
  it("gratuită cu ≥ 24h înainte: refund integral", () => {
    const p = planCancellation(confirmed(24));
    expect(p).toMatchObject({ ok: true, free: true, feeBani: 0, refundBani: 540_00 });
  });

  it("sub 24h: reține 15% din prețul ședinței", () => {
    const p = planCancellation(confirmed(23.9));
    expect(p).toMatchObject({ ok: true, free: false, feeBani: 81_00, refundBani: 459_00 });
  });

  it("folosește politica salvată pe rezervare, nu cea curentă", () => {
    const p = planCancellation(confirmed(30, { policy: { freeHoursBefore: 48, lateFeePercent: 50 } }));
    expect(p).toMatchObject({ ok: true, free: false, feeBani: 270_00, refundBani: 270_00 });
  });

  it("nu returnează mai mult decât a rămas nerambursat", () => {
    const p = planCancellation(confirmed(48, { refundedBani: 500_00 }));
    expect(p).toMatchObject({ ok: true, refundBani: 40_00 });
  });

  it("pachet prepaid: returnează doar ședința anulată", () => {
    const p = planCancellation(confirmed(48, { priceBani: 435_00, paidBani: 4 * 435_00 }));
    expect(p).toMatchObject({ ok: true, free: true, refundBani: 435_00 });
  });

  it("neplătită (pagina de plată deschisă): fără taxă, nimic de rambursat", () => {
    const p = planCancellation(confirmed(2, { status: "pending_payment", paidBani: 0 }));
    expect(p).toMatchObject({ ok: true, feeBani: 0, refundBani: 0 });
  });

  it("refuză anularea în stările finale sau după ora rezervării", () => {
    for (const status of ["cancelled", "expired", "in_progress", "completed"] as const) {
      expect(planCancellation(confirmed(48, { status })).ok).toBe(false);
    }
    expect(planCancellation(confirmed(-1)).ok).toBe(false);
  });
});

describe("refundStatus", () => {
  it("traduce statusul Stripe", () => {
    expect(refundStatus("succeeded")).toBe("succeeded");
    expect(refundStatus("pending")).toBe("pending");
    expect(refundStatus("requires_action")).toBe("pending");
    expect(refundStatus("failed")).toBe("failed");
    expect(refundStatus("canceled")).toBe("failed");
  });
});

describe("linkul de anulare", () => {
  const secret = "un-secret-de-test-destul-de-lung";
  it("tokenul valid trece, altul nu", () => {
    const t = signBookingToken("MSC-7K2QA", secret);
    expect(verifyBookingToken("MSC-7K2QA", t, secret)).toBe(true);
    expect(verifyBookingToken("MSC-7K2QB", t, secret)).toBe(false);
    expect(verifyBookingToken("MSC-7K2QA", t, "alt-secret-de-test-destul-de-lung")).toBe(false);
    expect(verifyBookingToken("MSC-7K2QA", "scurt", secret)).toBe(false);
  });
});
