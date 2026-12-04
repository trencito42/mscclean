import { recommendHours, type QuoteInput } from "@/lib/pricing";
import type { BusinessSettings, FrequencyId } from "@/lib/settings";

export interface BookingState {
  serviceTypeId: string;
  rooms: number;
  conditionId: string;
  hours: number;
  /** true după ce clientul a schimbat orele de mână; nu mai le recalculăm. */
  hoursTouched: boolean;
  /** id → cantitate */
  extras: Record<string, number>;
  frequencyId: FrequencyId;
  paymentMode: "per_session" | "prepaid";
  day: string | null;
  slotStart: string | null;
  name: string;
  phone: string;
  email: string;
  street: string;
  details: string;
  area: string;
  accessNotes: string;
  acceptTerms: boolean;
}

export type BookingAction =
  | { type: "set"; patch: Partial<BookingState> }
  | { type: "home"; patch: { rooms?: number; conditionId?: string }; settings: BusinessSettings }
  | { type: "hours"; hours: number }
  | { type: "extraQty"; id: string; qty: number };

export function bookingReducer(state: BookingState, action: BookingAction): BookingState {
  switch (action.type) {
    case "home": {
      // Camerele și starea locuinței recalculează orele recomandate,
      // până când clientul alege singur orele.
      const next = { ...state, ...action.patch };
      if (!state.hoursTouched) next.hours = recommendHours(action.settings, next.conditionId, next.rooms);
      return next;
    }
    case "hours":
      return { ...state, hours: action.hours, hoursTouched: true };
    case "extraQty": {
      const extras = { ...state.extras };
      if (action.qty <= 0) delete extras[action.id];
      else extras[action.id] = action.qty;
      return { ...state, extras };
    }
    case "set": {
      const next = { ...state, ...action.patch };
      // Ziua nouă = altă listă de ore; ora veche nu mai e valabilă.
      if (action.patch.day !== undefined && action.patch.day !== state.day && action.patch.slotStart === undefined) {
        next.slotStart = null;
      }
      return next;
    }
  }
}

const clampInt = (raw: string | undefined, min: number, max: number, fallback: number) => {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Starea inițială, cu alegerile venite din pagina principală (?camere=2&stare=dirty&tip=airbnb). */
export function initialBookingState(
  s: BusinessSettings,
  params: { camere?: string; stare?: string; tip?: string },
): BookingState {
  const services = s.serviceTypes.filter((t) => t.active);
  const service = services.find((t) => t.id === params.tip) ?? services[0];
  const condition = s.estimate.conditions.find((c) => c.id === params.stare) ?? s.estimate.conditions[0];
  const rooms = clampInt(params.camere, 1, s.estimate.maxRooms, 2);
  return {
    serviceTypeId: service.id,
    rooms,
    conditionId: condition.id,
    hours: recommendHours(s, condition.id, rooms),
    hoursTouched: false,
    extras: {},
    frequencyId: "once",
    paymentMode: "per_session",
    day: null,
    slotStart: null,
    name: "",
    phone: "",
    email: "",
    street: "",
    details: "",
    area: "",
    accessNotes: "",
    acceptTerms: false,
  };
}

export function toQuoteInput(state: BookingState): QuoteInput {
  return {
    serviceTypeId: state.serviceTypeId,
    hours: state.hours,
    extras: Object.entries(state.extras).map(([id, qty]) => ({ id, qty })),
    frequencyId: state.frequencyId,
    paymentMode: state.paymentMode,
  };
}

const dateFmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Bucharest", ...opts });

const longFmt = dateFmt({ weekday: "long", day: "numeric", month: "long" });
const timeFmt = dateFmt({ hour: "2-digit", minute: "2-digit" });

/** „luni, 7 decembrie, ora 09:00” */
export function formatWhen(iso: string): string {
  const d = new Date(iso);
  return `${longFmt.format(d)}, ora ${timeFmt.format(d)}`;
}

/** Eticheta unei zile din bandă: { dow: "lun.", num: "7", month: "dec." } */
export function dayParts(day: string) {
  // amiaza evită orice problemă de fus orar la formatare
  const d = new Date(`${day}T12:00:00Z`);
  return {
    dow: dateFmt({ weekday: "short" }).format(d),
    num: dateFmt({ day: "numeric" }).format(d),
    month: dateFmt({ month: "short" }).format(d),
    long: dateFmt({ weekday: "long", day: "numeric", month: "long" }).format(d),
  };
}
