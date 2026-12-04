-- Aceeași echipă nu poate avea două curățenii care se suprapun.
-- Rezervările anulate/expirate nu contează. Postgres refuză al doilea INSERT
-- chiar dacă doi clienți apasă „Plătește” în aceeași secundă.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_no_team_overlap"
  EXCLUDE USING gist (
    "team_id" WITH =,
    tstzrange("starts_at", "ends_at", '[)') WITH &&
  ) WHERE ("team_id" IS NOT NULL AND "status" NOT IN ('cancelled', 'expired'));
