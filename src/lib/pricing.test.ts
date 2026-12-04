import { describe, expect, it } from "vitest";
import { cancellationOutcome, computeQuote, QuoteError, recommendHours, type QuoteInput } from "./pricing";
import { computeAvailability, zonedDay, zonedTime, zonedToDate } from "./slots";
import { businessSettingsSchema, DEFAULT_SETTINGS, type BusinessSettings } from "./settings";

const base: QuoteInput = {
  serviceTypeId: "standard",
  hours: 3,
  extras: [],
  frequencyId: "once",
  paymentMode: "per_session",
};

const s = DEFAULT_SETTINGS;

describe("setări", () => {
  it("valorile implicite trec validarea", () => {
    expect(businessSettingsSchema.safeParse(DEFAULT_SETTINGS).success).toBe(true);
  });
});

describe("computeQuote (pe oră)", () => {
  it("minim 3 ore × 90 lei × 2 oameni = 540 lei", () => {
    const q = computeQuote(base, s);
    expect(q.listPrice).toBe(540_00);
    expect(q.totalDue).toBe(540_00);
    expect(q.durationMinutes).toBe(180);
  });

  it("refuză sub minimul de ore și peste maxim", () => {
    expect(() => computeQuote({ ...base, hours: 2 }, s)).toThrow(QuoteError);
    expect(() => computeQuote({ ...base, hours: 9 }, s)).toThrow(QuoteError);
    expect(() => computeQuote({ ...base, hours: 3.5 }, s)).toThrow(QuoteError); // pas de 1 oră
  });

  it("acceptă jumătăți de oră dacă pasul e 0,5", () => {
    const half: BusinessSettings = { ...s, pricing: { ...s.pricing, hourStep: 0.5 } };
    expect(computeQuote({ ...base, hours: 3.5 }, half).listPrice).toBe(630_00);
  });

  it("Airbnb are același tarif", () => {
    expect(computeQuote({ ...base, serviceTypeId: "airbnb" }, s).listPrice).toBe(540_00);
  });

  it("extra cu cantitate adaugă preț și timp", () => {
    const q = computeQuote({ ...base, hours: 4, extras: [{ id: "sofa", qty: 1 }, { id: "armchair", qty: 2 }] }, s);
    expect(q.listPrice).toBe(720_00 + 150_00 + 120_00);
    expect(q.durationMinutes).toBe(240 + 60 + 60);
  });

  it("refuză extra inexistent, dezactivat, duplicat sau peste cantitatea maximă", () => {
    expect(() => computeQuote({ ...base, extras: [{ id: "jacuzzi", qty: 1 }] }, s)).toThrow(QuoteError);
    expect(() => computeQuote({ ...base, extras: [{ id: "sofa", qty: 9 }] }, s)).toThrow(QuoteError);
    expect(() =>
      computeQuote({ ...base, extras: [{ id: "sofa", qty: 1 }, { id: "sofa", qty: 1 }] }, s),
    ).toThrow(QuoteError);
    const off: BusinessSettings = { ...s, extras: s.extras.map((e) => ({ ...e, active: false })) };
    expect(() => computeQuote({ ...base, extras: [{ id: "sofa", qty: 1 }] }, off)).toThrow(QuoteError);
  });

  it("reducere săptămânală, plată per ședință", () => {
    const q = computeQuote({ ...base, frequencyId: "weekly" }, s);
    expect(q.discountPercent).toBe(15);
    expect(q.sessionPrice).toBe(459_00); // 540 × 0,85
    expect(q.sessionsCharged).toBe(1);
  });

  it("pachet în avans: reducere în plus și 4 ședințe", () => {
    const q = computeQuote({ ...base, frequencyId: "weekly", paymentMode: "prepaid" }, s);
    expect(q.discountPercent).toBe(20);
    expect(q.sessionPrice).toBe(432_00);
    expect(q.totalDue).toBe(1728_00);
    expect(q.savings).toBe(432_00);
  });

  it("o singură dată nu poate fi prepaid", () => {
    const q = computeQuote({ ...base, paymentMode: "prepaid" }, s);
    expect(q.paymentMode).toBe("per_session");
    expect(q.sessionsCharged).toBe(1);
  });

  it("rotunjește la leu", () => {
    const q = computeQuote({ ...base, hours: 5, frequencyId: "monthly", extras: [{ id: "armchair", qty: 1 }] }, s);
    expect(q.sessionPrice % 100).toBe(0);
  });

  it("totul vine din setări (nimic hardcodat)", () => {
    const custom: BusinessSettings = {
      ...s,
      pricing: { ...s.pricing, hourlyRatePerPerson: 100_00, teamSize: 3 },
      frequencies: s.frequencies.map((f) => (f.id === "weekly" ? { ...f, discountPercent: 25 } : f)),
    };
    expect(computeQuote(base, custom).listPrice).toBe(900_00);
    expect(computeQuote({ ...base, frequencyId: "weekly" }, custom).discountPercent).toBe(25);
  });
});

describe("recommendHours", () => {
  it("după cât de murdar e", () => {
    expect(recommendHours(s, "normal", 2)).toBe(3);
    expect(recommendHours(s, "dirty", 2)).toBe(4);
    expect(recommendHours(s, "very", 1)).toBe(5);
  });
  it("o oră în plus pentru locuințe mari, fără să treacă de maxim", () => {
    expect(recommendHours(s, "normal", 4)).toBe(4);
    expect(recommendHours({ ...s, pricing: { ...s.pricing, maxHours: 5 } }, "very", 6)).toBe(5);
  });
});

describe("cancellationOutcome", () => {
  const policy = { freeHoursBefore: 24, lateFeePercent: 15 };
  const startsAt = new Date("2026-12-10T09:00:00Z");

  it("gratuit cu peste 24h înainte", () => {
    const r = cancellationOutcome(startsAt, new Date("2026-12-09T08:59:00Z"), 200_00, policy);
    expect(r).toMatchObject({ free: true, feeBani: 0, refundBani: 200_00 });
  });

  it("exact la 24h e încă gratuit", () => {
    expect(cancellationOutcome(startsAt, new Date("2026-12-09T09:00:00Z"), 200_00, policy).free).toBe(true);
  });

  it("15% sub 24h", () => {
    const r = cancellationOutcome(startsAt, new Date("2026-12-09T20:00:00Z"), 200_00, policy);
    expect(r).toMatchObject({ free: false, feeBani: 30_00, refundBani: 170_00 });
  });
});

describe("sloturi", () => {
  it("convertește ora României corect, iarna și vara", () => {
    expect(zonedToDate("2026-12-07", "09:00").toISOString()).toBe("2026-12-07T07:00:00.000Z");
    expect(zonedToDate("2026-07-07", "09:00").toISOString()).toBe("2026-07-07T06:00:00.000Z");
    const d = new Date("2026-12-07T22:30:00Z");
    expect(zonedDay(d)).toBe("2026-12-08");
    expect(zonedTime(d)).toBe("00:30");
  });

  const now = new Date("2026-12-04T10:00:00Z"); // vineri, 12:00 în București

  it("duminica e închis, iar slotul se termină până la închidere", () => {
    const days = computeAvailability({ settings: s, durationMinutes: 180, teamIds: ["a", "b"], busy: [], now, days: 4 });
    const sunday = days.find((d) => d.day === "2026-12-06");
    expect(sunday?.open).toBe(false);
    const monday = days.find((d) => d.day === "2026-12-07")!;
    expect(monday.slots.at(-1)?.time).toBe("15:00"); // 15:00 + 3h = 18:00
  });

  it("respectă timpul minim până la rezervare (12h)", () => {
    const days = computeAvailability({ settings: s, durationMinutes: 120, teamIds: ["a"], busy: [], now, days: 1 });
    expect(days[0].slots.every((x) => !x.available)).toBe(true);
  });

  it("un slot e ocupat doar când toate echipele sunt ocupate", () => {
    const start = zonedToDate("2026-12-07", "10:00");
    const end = zonedToDate("2026-12-07", "13:00");
    const busyOne = [{ startsAt: start, endsAt: end, kind: "booking" as const, teamId: "a" }];
    const slotAt = (busy: typeof busyOne, time: string) =>
      computeAvailability({ settings: s, durationMinutes: 120, teamIds: ["a", "b"], busy, now, days: 4 })
        .find((d) => d.day === "2026-12-07")!
        .slots.find((x) => x.time === time)!;
    expect(slotAt(busyOne, "11:00").available).toBe(true);
    const busyBoth = [...busyOne, { ...busyOne[0], teamId: "b" }];
    expect(slotAt(busyBoth, "11:00").available).toBe(false);
    expect(slotAt(busyBoth, "08:00").available).toBe(true); // 08–10 nu se suprapune
    expect(slotAt(busyBoth, "09:00").available).toBe(false); // 09–11 se suprapune
  });

  it("o perioadă blocată pentru toată firma închide sloturile", () => {
    const busy = [
      {
        startsAt: zonedToDate("2026-12-07", "00:00"),
        endsAt: zonedToDate("2026-12-08", "00:00"),
        kind: "block" as const,
        teamId: null,
      },
    ];
    const monday = computeAvailability({ settings: s, durationMinutes: 120, teamIds: ["a", "b"], busy, now, days: 4 }).find(
      (d) => d.day === "2026-12-07",
    )!;
    expect(monday.slots.every((x) => !x.available)).toBe(true);
  });
});
