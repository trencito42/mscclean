import { z } from "zod";
import { teamHourlyRate, type BusinessSettings, type FrequencyId } from "./settings";

/**
 * Motorul de preț, pe oră: ore × tarif/om × oameni în echipă, + extra.
 * E folosit și în browser (preț live) și pe server (suma care se încasează).
 * Serverul recalculează mereu: nu avem încredere în suma trimisă de client.
 */

export const quoteInputSchema = z.object({
  serviceTypeId: z.string().min(1),
  hours: z.number().positive(),
  extras: z
    .array(z.object({ id: z.string().min(1), qty: z.number().int().min(1) }))
    .max(20),
  frequencyId: z.enum(["once", "weekly", "biweekly", "monthly"]),
  paymentMode: z.enum(["per_session", "prepaid"]),
});

export type QuoteInput = z.infer<typeof quoteInputSchema>;

export interface QuoteLine {
  label: string;
  amount: number;
}

export interface Quote {
  /** Preț per curățenie înainte de reduceri. */
  listPrice: number;
  /** Reducerea totală aplicată (frecvență + plată în avans). */
  discountPercent: number;
  /** Preț per curățenie după reduceri, rotunjit la leu. */
  sessionPrice: number;
  /** Câte curățenii se plătesc acum (1 sau pachetul prepaid). */
  sessionsCharged: number;
  /** Suma de plată acum. */
  totalDue: number;
  /** Cât economisește clientul față de prețul de listă, pe suma de acum. */
  savings: number;
  hours: number;
  /** Cât blocăm în calendar: orele + timpul pentru extra. */
  durationMinutes: number;
  frequencyId: FrequencyId;
  paymentMode: "per_session" | "prepaid";
  lines: QuoteLine[];
}

export class QuoteError extends Error {}

const roundToLeu = (bani: number) => Math.round(bani / 100) * 100;

export function computeQuote(input: QuoteInput, s: BusinessSettings): Quote {
  const service = s.serviceTypes.find((t) => t.id === input.serviceTypeId && t.active);
  if (!service) throw new QuoteError("Tip de curățenie indisponibil.");

  const frequency = s.frequencies.find((f) => f.id === input.frequencyId && f.active);
  if (!frequency) throw new QuoteError("Frecvență indisponibilă.");

  const { pricing } = s;
  const { hours } = input;
  if (hours < pricing.minHours) throw new QuoteError(`Comanda minimă e de ${hoursLabel(pricing.minHours)}.`);
  if (hours > pricing.maxHours) throw new QuoteError(`Maximum ${hoursLabel(pricing.maxHours)} într-o vizită.`);
  if (!isOnStep(hours, pricing.minHours, pricing.hourStep)) throw new QuoteError("Număr de ore invalid.");

  const seen = new Set<string>();
  const extras = input.extras.map(({ id, qty }) => {
    if (seen.has(id)) throw new QuoteError("Serviciu extra duplicat.");
    seen.add(id);
    const extra = s.extras.find((e) => e.id === id && e.active);
    if (!extra) throw new QuoteError("Serviciu extra indisponibil.");
    if (qty > extra.maxQty) throw new QuoteError(`Maximum ${extra.maxQty} × ${extra.label.toLowerCase()}.`);
    return { extra, qty };
  });

  const labor = Math.round(hours * teamHourlyRate(s));
  const lines: QuoteLine[] = [
    {
      label: `${hoursLabel(hours)} × ${pricing.teamSize} ${pricing.teamSize === 1 ? "om" : "oameni"}`,
      amount: labor,
    },
  ];
  for (const { extra, qty } of extras) {
    lines.push({ label: qty > 1 ? `${extra.label} × ${qty}` : extra.label, amount: extra.price * qty });
  }
  const listPrice = lines.reduce((sum, l) => sum + l.amount, 0);

  const recurring = frequency.intervalDays > 0;
  const prepaid = recurring && s.prepay.enabled && input.paymentMode === "prepaid";
  const paymentMode = prepaid ? "prepaid" : "per_session";

  const discountPercent = Math.min(100, frequency.discountPercent + (prepaid ? s.prepay.extraDiscountPercent : 0));
  const sessionPrice = roundToLeu(listPrice * (1 - discountPercent / 100));
  const sessionsCharged = prepaid ? s.prepay.sessions : 1;
  const totalDue = sessionPrice * sessionsCharged;

  const durationMinutes = Math.round(hours * 60) + extras.reduce((sum, { extra, qty }) => sum + extra.minutes * qty, 0);

  return {
    listPrice,
    discountPercent,
    sessionPrice,
    sessionsCharged,
    totalDue,
    savings: listPrice * sessionsCharged - totalDue,
    hours,
    durationMinutes,
    frequencyId: frequency.id,
    paymentMode,
    lines,
  };
}

function isOnStep(hours: number, min: number, step: number) {
  const k = (hours - min) / step;
  return Math.abs(k - Math.round(k)) < 1e-9;
}

/** Câte ore recomandăm, după cât de murdar e și câte camere are. */
export function recommendHours(s: BusinessSettings, conditionId: string, rooms: number): number {
  const condition = s.estimate.conditions.find((c) => c.id === conditionId) ?? s.estimate.conditions[0];
  const extra = rooms >= s.estimate.largeHomeRooms ? s.estimate.largeHomeExtraHours : 0;
  const raw = condition.recommendedHours + extra;
  const stepped = s.pricing.minHours + Math.ceil((raw - s.pricing.minHours) / s.pricing.hourStep) * s.pricing.hourStep;
  return Math.min(s.pricing.maxHours, Math.max(s.pricing.minHours, stepped));
}

export interface CancellationOutcome {
  free: boolean;
  feeBani: number;
  refundBani: number;
  hoursLeft: number;
}

/**
 * Anulare: gratuită dacă mai sunt cel puțin `freeHoursBefore` ore până la
 * curățenie; altfel se reține `lateFeePercent` din prețul ședinței.
 * Politica vine din snapshot-ul rezervării, nu din setările curente.
 */
export function cancellationOutcome(
  startsAt: Date,
  now: Date,
  paidBani: number,
  policy: { freeHoursBefore: number; lateFeePercent: number },
): CancellationOutcome {
  const hoursLeft = (startsAt.getTime() - now.getTime()) / 3_600_000;
  const free = hoursLeft >= policy.freeHoursBefore;
  const feeBani = free ? 0 : Math.round((paidBani * policy.lateFeePercent) / 100);
  return { free, feeBani, refundBani: paidBani - feeBani, hoursLeft };
}

export function hoursLabel(h: number) {
  const text = Number.isInteger(h) ? String(h) : h.toLocaleString("ro-RO");
  return h === 1 ? "1 oră" : `${text} ore`;
}

export function roomsLabel(n: number) {
  return n === 1 ? "1 cameră" : `${n} camere`;
}

export function durationLabel(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? hoursLabel(h) : `${hoursLabel(h)} și ${m} min`;
}
