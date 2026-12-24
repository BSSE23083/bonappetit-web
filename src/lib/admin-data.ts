import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { toFlavour, toProduct } from "./queries";

/* Uncached reads for the admin panel. Always call requireAdmin() first. */

export async function listProductsAdmin() {
  const db = await getDb();
  const rows = await db.select().from(schema.products).orderBy(asc(schema.products.category), asc(schema.products.sort), asc(schema.products.id));
  return rows.map((r) => ({ ...toProduct(r), sort: r.sort }));
}

export async function getProductAdmin(slug: string) {
  const db = await getDb();
  const [r] = await db.select().from(schema.products).where(eq(schema.products.slug, slug)).limit(1);
  return r ? { ...toProduct(r), sort: r.sort } : null;
}

export async function listFlavoursAdmin() {
  const db = await getDb();
  const rows = await db.select().from(schema.flavours).orderBy(asc(schema.flavours.kind), asc(schema.flavours.sort));
  return rows.map(toFlavour);
}
