import "server-only";
import { and, eq, gt, inArray, lt, or } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { BusinessSettings } from "@/lib/settings";
import { computeAvailability, type BusyInterval } from "@/lib/slots";

type Db = NonNullable<ReturnType<typeof getDb>>;
/** Merge și în interiorul unei tranzacții. */
type Executor = Pick<Db, "select">;

/** Echipele active; fără bază de date, echipe virtuale după setări. */
export async function loadTeamIds(db: Executor | null, s: BusinessSettings): Promise<string[]> {
  if (!db) return Array.from({ length: s.schedule.teams }, (_, i) => `demo-team-${i + 1}`);
  const rows = await db.select({ id: schema.teams.id }).from(schema.teams).where(eq(schema.teams.active, true));
  return rows.map((r) => r.id);
}

/** Tot ce ocupă calendarul între from și to. */
export async function loadBusy(db: Executor | null, from: Date, to: Date, now = new Date()): Promise<BusyInterval[]> {
  if (!db) return [];
  const b = schema.bookings;
  const bookingRows = await db
    .select({ startsAt: b.startsAt, endsAt: b.endsAt, teamId: b.teamId })
    .from(b)
    .where(
      and(
        lt(b.startsAt, to),
        gt(b.endsAt, from),
        or(
          inArray(b.status, ["confirmed", "in_progress", "completed"]),
          // rezervările în curs de plată țin slotul doar până expiră
          and(eq(b.status, "pending_payment"), gt(b.holdExpiresAt, now)),
        ),
      ),
    );
  const p = schema.blockedPeriods;
  const blockRows = await db
    .select({ startsAt: p.startsAt, endsAt: p.endsAt, teamId: p.teamId })
    .from(p)
    .where(and(lt(p.startsAt, to), gt(p.endsAt, from)));

  return [
    ...bookingRows.map((r) => ({ ...r, kind: "booking" as const })),
    ...blockRows.map((r) => ({ ...r, kind: "block" as const })),
  ];
}

export async function availabilityFor(s: BusinessSettings, durationMinutes: number, now = new Date()) {
  const db = getDb();
  const to = new Date(now.getTime() + (s.schedule.bookingWindowDays + 1) * 86_400_000);
  const [teamIds, busy] = await Promise.all([loadTeamIds(db, s), loadBusy(db, now, to, now)]);
  return computeAvailability({ settings: s, durationMinutes, teamIds, busy, now });
}

