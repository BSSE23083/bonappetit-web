import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import path from "node:path";
import * as schema from "./schema";
import { seedIfEmpty, upgradeCatalog } from "./seed";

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

  let client: InstanceType<typeof PGlite> | undefined;
  const open = async () => {
    if (dir) (await import("node:fs")).mkdirSync(dir, { recursive: true });
    client = new PGlite(dir);
    await client.waitReady;
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    await seedIfEmpty(db);
    await upgradeCatalog(db);
    return db as unknown as DB;
  };

  try {
    return await open();
  } catch (e) {
    if (!dir) throw e;
    // The local database files are damaged (usually the dev server was killed mid-write).
    // Keep the old files for reference and start a fresh local database.
    const fs = await import("node:fs");
    await client?.close().catch(() => {});
    const backup = `${dir}-broken-${Date.now()}`;
    try {
      fs.renameSync(dir, backup);
    } catch {
      // Windows can keep the damaged files locked until the process exits.
      fs.cpSync(dir, backup, { recursive: true });
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
    console.warn(`\n⚠ Local database could not be opened, so a fresh one was created.\n  Old files moved to ${backup}\n  Reason: ${(e as Error).message}\n`);
    return open();
  }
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
