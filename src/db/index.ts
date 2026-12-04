import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

type Db = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as { db?: Db };

/** null când DATABASE_URL lipsește: aplicația rulează în mod demo. */
export function getDb(): Db | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!globalForDb.db) {
    globalForDb.db = drizzle(postgres(url, { max: 10 }), { schema });
  }
  return globalForDb.db;
}

export { schema };
