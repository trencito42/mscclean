import { z } from "zod";

/**
 * Toate valorile de business stau aici, într-un singur obiect validat.
 * În producție vin din tabelul `settings` (cheia "business") și se editează
 * din admin. Banii sunt în bani (RON × 100), ca să evităm erori de rotunjire.
 *
 * Model de preț (de la client, 4 dec. 2026): tarif pe oră pe om, echipă de 2,
 * minim 3 ore. Totul e inclus (geamuri, frigider, cuptor, balcon, produse).
 * Extra se plătesc doar canapele/fotolii/saltele (injecție-extracție).
 */

const money = z.number().int().nonnegative();
const percent = z.number().min(0).max(100);

export const serviceTypeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string(),
  active: z.boolean(),
});

/** Cât de murdar e: ajută clientul să aleagă câte ore. */
export const conditionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  /** Varianta scurtă pentru taburi (un singur rând pe telefon). Lipsă = label. */
  shortLabel: z.string().min(1).optional(),
  description: z.string(),
  recommendedHours: z.number().positive(),
});

export const extraSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  /** „bucată”, „loc” etc., pentru afișare */
  unit: z.string().min(1),
  price: money,
  /** Timp adăugat la programare pentru fiecare bucată. */
  minutes: z.number().int().nonnegative(),
  maxQty: z.number().int().min(1),
  active: z.boolean(),
});

export const frequencySchema = z.object({
  id: z.enum(["once", "weekly", "biweekly", "monthly"]),
  label: z.string().min(1),
  /** Zile între curățenii; 0 = o singură dată. */
  intervalDays: z.number().int().nonnegative(),
  discountPercent: percent,
  active: z.boolean(),
});

export const businessSettingsSchema = z.object({
  currency: z.literal("RON"),
  pricing: z.object({
    hourlyRatePerPerson: money,
    teamSize: z.number().int().min(1),
    minHours: z.number().positive(),
    maxHours: z.number().positive(),
    /** Pasul la alegerea orelor (1 = ore întregi, 0.5 = jumătăți). */
    hourStep: z.number().positive(),
  }),
  estimate: z.object({
    conditions: z.array(conditionSchema).min(1),
    /** De la câte camere recomandăm ore în plus. */
    largeHomeRooms: z.number().int().min(1),
    largeHomeExtraHours: z.number().nonnegative(),
    maxRooms: z.number().int().min(1),
  }),
  serviceTypes: z.array(serviceTypeSchema).min(1),
  extras: z.array(extraSchema),
  frequencies: z.array(frequencySchema).min(1),
  prepay: z.object({
    enabled: z.boolean(),
    /** Câte curățenii conține pachetul plătit în avans. */
    sessions: z.number().int().min(2),
    /** Reducere în plus față de reducerea de frecvență. */
    extraDiscountPercent: percent,
  }),
  cancellation: z.object({
    freeHoursBefore: z.number().int().nonnegative(),
    lateFeePercent: percent,
  }),
  schedule: z.object({
    /** 0 = duminică … 6 = sâmbătă */
    workDays: z.array(z.number().int().min(0).max(6)),
    dayStart: z.string().regex(/^\d{2}:\d{2}$/),
    dayEnd: z.string().regex(/^\d{2}:\d{2}$/),
    slotStepMinutes: z.number().int().positive(),
    /** Folosit doar fără bază de date; altfel contează echipele din DB. */
    teams: z.number().int().min(1),
    minLeadHours: z.number().int().nonnegative(),
    bookingWindowDays: z.number().int().positive(),
    /** Cât timp e ținut slotul cât clientul plătește. */
    holdMinutes: z.number().int().positive(),
  }),
  areas: z.array(z.string().min(1)).min(1),
  included: z.array(z.string()),
  notIncluded: z.array(z.string()),
});

export type BusinessSettings = z.infer<typeof businessSettingsSchema>;
export type ServiceType = z.infer<typeof serviceTypeSchema>;
export type Condition = z.infer<typeof conditionSchema>;
export type Extra = z.infer<typeof extraSchema>;
export type Frequency = z.infer<typeof frequencySchema>;
export type FrequencyId = Frequency["id"];

export const DEFAULT_SETTINGS: BusinessSettings = {
  currency: "RON",
  pricing: {
    hourlyRatePerPerson: 90_00,
    teamSize: 2,
    minHours: 3,
    maxHours: 8,
    hourStep: 1,
  },
  estimate: {
    conditions: [
      {
        id: "normal",
        label: "Întreținere",
        shortLabel: "Normal",
        description: "Curățată regulat, doar praf și urme obișnuite.",
        recommendedHours: 3,
      },
      {
        id: "dirty",
        label: "Destul de murdar",
        shortLabel: "Murdar",
        description: "N-a mai fost făcută curat de câteva săptămâni.",
        recommendedHours: 4,
      },
      {
        id: "very",
        label: "Foarte murdar",
        description: "Grăsime, depuneri, mult de lucru.",
        recommendedHours: 5,
      },
    ],
    largeHomeRooms: 4,
    largeHomeExtraHours: 1,
    maxRooms: 8,
  },
  serviceTypes: [
    {
      id: "standard",
      label: "Locuința mea",
      description: "Curățenie completă, cu produsele noastre.",
      active: true,
    },
    {
      id: "airbnb",
      label: "Airbnb",
      description: "Plus schimbat lenjeria și prosoapele, puse consumabilele (lăsate de proprietar).",
      active: true,
    },
  ],
  // PREȚURI DE TEST pentru extra: de confirmat cu clientul.
  extras: [
    { id: "sofa", label: "Canapea", unit: "bucată", price: 150_00, minutes: 60, maxQty: 4, active: true },
    { id: "armchair", label: "Fotoliu", unit: "bucată", price: 60_00, minutes: 30, maxQty: 6, active: true },
    { id: "mattress", label: "Saltea", unit: "bucată", price: 120_00, minutes: 45, maxQty: 4, active: true },
  ],
  frequencies: [
    { id: "once", label: "O dată", intervalDays: 0, discountPercent: 0, active: true },
    { id: "monthly", label: "Lunar", intervalDays: 28, discountPercent: 5, active: true },
    { id: "biweekly", label: "La 2 săptămâni", intervalDays: 14, discountPercent: 10, active: true },
    { id: "weekly", label: "Săptămânal", intervalDays: 7, discountPercent: 15, active: true },
  ],
  prepay: { enabled: true, sessions: 4, extraDiscountPercent: 5 },
  cancellation: { freeHoursBefore: 24, lateFeePercent: 15 },
  schedule: {
    workDays: [1, 2, 3, 4, 5, 6],
    dayStart: "08:00",
    dayEnd: "18:00",
    slotStepMinutes: 60,
    teams: 1,
    minLeadHours: 12,
    bookingWindowDays: 30,
    holdMinutes: 15,
  },
  areas: ["Sector 1", "Sector 2", "Sector 3", "Sector 4", "Sector 5", "Sector 6", "Ilfov"],
  included: [
    "Toate produsele, soluțiile și lavetele",
    "Geamuri, frigider, cuptor și balcon",
    "Baie, bucătărie, praf, aspirat și spălat pe jos",
    "Transport în București și Ilfov",
  ],
  notIncluded: ["Spălat și călcat rufe", "Consumabile: hârtie igienică, saci, șervețele, săpun"],
};

/** Tariful pe oră al întregii echipe (90 × 2 = 180 lei). */
export const teamHourlyRate = (s: BusinessSettings) => s.pricing.hourlyRatePerPerson * s.pricing.teamSize;

export function formatRon(bani: number): string {
  const lei = bani / 100;
  return `${lei.toLocaleString("ro-RO", {
    minimumFractionDigits: Number.isInteger(lei) ? 0 : 2,
    maximumFractionDigits: 2,
  })} lei`;
}
