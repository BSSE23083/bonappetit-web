/**
 * One-time database setup for production (and optional locally).
 *   npm run db:setup
 * Creates/updates tables (migrations) and inserts starter data if the DB is empty.
 * Reads DATABASE_URL from .env.local or the environment.
 */
import path from "node:path";
import * as schema from "../src/db/schema";
import { seedIfEmpty, upgradeCatalog } from "../src/db/seed";

async function main() {
  const url = process.env.DATABASE_URL;
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  if (url) {
    const postgres = (await import("postgres")).default;
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const client = postgres(url, { prepare: false, max: 1 });
    const db = drizzle(client, { schema });
    console.log("› Running migrations on", new URL(url).host);
    await migrate(db, { migrationsFolder });
    const seeded = await seedIfEmpty(db);
    console.log(seeded ? "› Inserted starter products, flavours and settings" : "› Database already has data, skipped seeding");
    if (await upgradeCatalog(db)) console.log("› Upgraded products, flavours and settings to the latest catalogue");
    await client.end();
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const dir = process.env.PGLITE_DIR || path.join(process.cwd(), ".data", "pglite");
    console.log("› No DATABASE_URL, using local database at", dir);
    (await import("node:fs")).mkdirSync(dir, { recursive: true });
    const client = new PGlite(dir);
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder });
    const seeded = await seedIfEmpty(db);
    console.log(seeded ? "› Inserted starter data" : "› Local database already set up");
    if (await upgradeCatalog(db)) console.log("› Upgraded products, flavours and settings to the latest catalogue");
    await client.close();
  }
  console.log("✓ Done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
