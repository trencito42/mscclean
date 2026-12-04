import type { BusinessSettings } from "./settings";

/**
 * Calculul sloturilor libere. Programul e mereu în ora României, indiferent
 * de fusul orar al serverului.
 */

export const TIME_ZONE = "Europe/Bucharest";

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function zonedParts(date: Date) {
  const p = Object.fromEntries(partsFormatter.formatToParts(date).map((x) => [x.type, x.value]));
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour),
    minute: Number(p.minute),
    second: Number(p.second),
  };
}

/** Diferența (ms) dintre ora României și UTC la momentul dat. */
function offsetMs(date: Date) {
  const p = zonedParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** „2026-12-07” + „09:00” în ora României → momentul exact (Date UTC). */
export function zonedToDate(day: string, time: string): Date {
  const [y, mo, d] = day.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let result = guess - offsetMs(new Date(guess));
  // a doua trecere corectează zilele cu schimbare de oră (vară/iarnă)
  result = guess - offsetMs(new Date(result));
  return new Date(result);
}

/** Ziua calendaristică (YYYY-MM-DD) în ora României. */
export function zonedDay(date: Date): string {
  const p = zonedParts(date);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function zonedTime(date: Date): string {
  const p = zonedParts(date);
  return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

function weekday(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const fromMinutes = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export interface BusyInterval {
  startsAt: Date;
  endsAt: Date;
  /**
   * booking: o rezervare; fără echipă alocată ocupă „o echipă oarecare”.
   * block: perioadă blocată; fără echipă blochează toată firma.
   */
  kind: "booking" | "block";
  teamId: string | null;
}

export interface Slot {
  /** ISO, momentul exact */
  start: string;
  /** „09:00”, ora României */
  time: string;
  available: boolean;
}

export interface DayAvailability {
  day: string;
  open: boolean;
  slots: Slot[];
}

const overlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) => aStart < bEnd && bStart < aEnd;

/** Echipele libere pe tot intervalul [start, end). */
export function freeTeams(start: Date, end: Date, teamIds: string[], busy: BusyInterval[]): string[] {
  const s = start.getTime();
  const e = end.getTime();
  const hits = busy.filter((b) => overlaps(s, e, b.startsAt.getTime(), b.endsAt.getTime()));
  if (hits.some((b) => b.kind === "block" && b.teamId === null)) return [];
  const taken = new Set(hits.filter((b) => b.teamId !== null).map((b) => b.teamId as string));
  const free = teamIds.filter((id) => !taken.has(id));
  const unassigned = hits.filter((b) => b.kind === "booking" && b.teamId === null).length;
  return free.slice(0, Math.max(0, free.length - unassigned));
}

export function computeAvailability(opts: {
  settings: BusinessSettings;
  durationMinutes: number;
  /** Echipele active. Fără DB: ["team-1", …] după settings.schedule.teams */
  teamIds: string[];
  busy: BusyInterval[];
  now: Date;
  /** Câte zile să întoarcă (implicit fereastra de rezervare). */
  days?: number;
}): DayAvailability[] {
  const { settings, durationMinutes, teamIds, busy, now } = opts;
  const sch = settings.schedule;
  const earliest = now.getTime() + sch.minLeadHours * 3_600_000;
  const dayStart = toMinutes(sch.dayStart);
  const dayEnd = toMinutes(sch.dayEnd);
  const total = opts.days ?? sch.bookingWindowDays;

  const today = zonedDay(now);
  const result: DayAvailability[] = [];

  for (let i = 0; i < total; i++) {
    const day = addDays(today, i);
    const open = sch.workDays.includes(weekday(day));
    const slots: Slot[] = [];
    if (open) {
      for (let m = dayStart; m + durationMinutes <= dayEnd; m += sch.slotStepMinutes) {
        const time = fromMinutes(m);
        const start = zonedToDate(day, time);
        const end = new Date(start.getTime() + durationMinutes * 60_000);
        const available = start.getTime() >= earliest && freeTeams(start, end, teamIds, busy).length > 0;
        slots.push({ start: start.toISOString(), time, available });
      }
    }
    result.push({ day, open: open && slots.length > 0, slots });
  }
  return result;
}
