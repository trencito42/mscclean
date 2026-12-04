import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { businessSettingsSchema, DEFAULT_SETTINGS, type BusinessSettings } from "./settings";

export const SETTINGS_KEY = "business";

/** Setările curente: din baza de date dacă există, altfel cele implicite. */
export async function getSettings(): Promise<BusinessSettings> {
  const db = getDb();
  if (!db) return DEFAULT_SETTINGS;
  const row = await db.query.settings.findFirst({ where: eq(schema.settings.key, SETTINGS_KEY) });
  if (!row) return DEFAULT_SETTINGS;
  const parsed = businessSettingsSchema.safeParse(row.value);
  if (!parsed.success) {
    console.error("Setări invalide în DB, folosesc valorile implicite:", parsed.error.issues);
    return DEFAULT_SETTINGS;
  }
  return parsed.data;
}
