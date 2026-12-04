/**
 * Pune în baza de date setările implicite și două echipe de test.
 * Rulare: npm run db:seed   (cu DATABASE_URL setat)
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";
import { DEFAULT_SETTINGS } from "../lib/settings.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Setează DATABASE_URL (vezi .env.example).");
  process.exit(1);
}

const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema });

await db
  .insert(schema.settings)
  .values({ key: "business", value: DEFAULT_SETTINGS })
  .onConflictDoNothing();

const existing = await db.select().from(schema.teams);
if (existing.length === 0) {
  await db.insert(schema.teams).values([{ name: "Echipa 1" }, { name: "Echipa 2" }]);
}

console.log("Seed gata.");
await client.end();
