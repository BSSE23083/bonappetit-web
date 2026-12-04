import { asc, eq, and } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, schema } from "@/db";
import { DEFAULT_SETTINGS } from "@/db/seed";
import type { FlavourRow, ProductRow, ShopSettings } from "@/db/schema";
import type { Category, Flavour, Product } from "./data";

/*
 * Read-side data access for the shop. These results are cached and tagged;
 * admin changes call updateTag("products" | "flavours" | "settings") so the
 * shop updates immediately after an edit.
 */

export function toProduct(r: ProductRow): Product {
  return {
    slug: r.slug,
    name: r.name,
    category: r.category,
    images: r.images,
    badge: r.badge ?? undefined,
    short: r.short,
    description: r.description,
    sizes: r.sizes,
    flavourIds: r.flavourIds,
    eggless: r.egglessPrice == null ? undefined : { available: true, price: r.egglessPrice },
    messageOnCake: r.messageOnCake,
    mixUpTo: r.mixUpTo ?? undefined,
    active: r.active,
  };
}

export function toFlavour(r: FlavourRow): Flavour {
  return { id: r.id, name: r.name, note: r.note, surcharge: r.surcharge, swatch: r.swatch, kind: r.kind, active: r.active };
}

export async function getProducts(category?: Category): Promise<Product[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  const db = await getDb();
  const where = category
    ? and(eq(schema.products.active, true), eq(schema.products.category, category))
    : eq(schema.products.active, true);
  const rows = await db.select().from(schema.products).where(where).orderBy(asc(schema.products.sort), asc(schema.products.id));
  return rows.map(toProduct);
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  const db = await getDb();
  const [row] = await db.select().from(schema.products).where(eq(schema.products.slug, slug)).limit(1);
  return row && row.active ? toProduct(row) : undefined;
}

export async function getBestsellers(): Promise<Product[]> {
  const all = await getProducts();
  const badged = all.filter((p) => p.badge);
  return [...badged, ...all.filter((p) => !p.badge)].slice(0, 4);
}

export async function getFlavours(): Promise<Flavour[]> {
  "use cache";
  cacheTag("flavours");
  cacheLife("hours");
  const db = await getDb();
  const rows = await db.select().from(schema.flavours).orderBy(asc(schema.flavours.kind), asc(schema.flavours.sort));
  return rows.map(toFlavour);
}

export async function getSettings(): Promise<ShopSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  const db = await getDb();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1)).limit(1);
  return { ...DEFAULT_SETTINGS, ...(row?.data ?? {}) };
}
