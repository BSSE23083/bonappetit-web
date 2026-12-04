import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import path from "node:path";
import * as schema from "./schema";
import { seedIfEmpty } from "./seed";

export type DB = PostgresJsDatabase<typeof schema>;

/**
 * Database connection.
 *
 * - DATABASE_URL set (production, e.g. Neon/Supabase Postgres): connects with postgres.js.
 *   Run `npm run db:setup` once to create tables and starter data.
 * - DATABASE_URL not set (your laptop): uses an embedded Postgres (PGlite) stored in
 *   ./.data/pglite, created, migrated and seeded automatically on first use.
 */
const globalForDb = globalThis as unknown as { __baDb?: Promise<DB> };

async function create(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const postgres = (await import("postgres")).default;
    // prepare:false keeps it compatible with pooled connections (Neon, Supabase pooler)
    const client = postgres(url, { prepare: false, max: 5 });
    return drizzle(client, { schema });
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Add your Postgres connection string in Vercel → Project → Settings → Environment Variables.");
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  // During `next build` many workers run at once, so each gets a throwaway in-memory copy.
  const building = process.env.NEXT_PHASE === "phase-production-build";
  const dir = building ? undefined : process.env.PGLITE_DIR || path.join(process.cwd(), ".data", "pglite");
  if (dir) (await import("node:fs")).mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  await seedIfEmpty(db);
  return db as unknown as DB;
}

export function getDb(): Promise<DB> {
  if (!globalForDb.__baDb) {
    globalForDb.__baDb = create().catch((e) => {
      globalForDb.__baDb = undefined;
      throw e;
    });
  }
  return globalForDb.__baDb;
}

export { schema };
