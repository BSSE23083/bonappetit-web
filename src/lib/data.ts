/**
 * Shared types and small helpers, safe to use in both server and client code.
 * Data itself now lives in the database (see src/db and src/lib/queries.ts).
 */
import type { ProductImage, ShopSettings, SizeOption } from "@/db/schema";

export type { ProductImage, ShopSettings, SizeOption };
export type Category = "cakes" | "brownies";

export type Product = {
  slug: string;
  name: string; // design name, never a flavour
  category: Category;
  images: ProductImage[];
  badge?: string;
  short: string;
  description: string;
  sizes: SizeOption[];
  flavourIds: string[];
  eggless?: { available: boolean; price: number };
  messageOnCake?: boolean;
  mixUpTo?: number;
  active?: boolean;
};

export type Flavour = {
  id: string;
  name: string;
  note: string;
  surcharge: number;
  swatch: string;
  kind: "cake" | "brownie";
  active?: boolean;
};

export const CUSTOM_GALLERY = [
  "/images/tiered-floral.jpg",
  "/images/red-doodle.jpg",
  "/images/textured-cake.jpg",
  "/images/blush-bouquet.jpg",
  "/images/pearl-lace.jpg",
  "/images/love-note.jpg",
];

export const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-US")}`;

export function productHref(p: Pick<Product, "slug" | "category">) {
  return `/${p.category}/${p.slug}`;
}

export function whatsappHref(number: string | undefined, text = "Hi Bon Appétit! I have a question.") {
  const n = (number ?? "").replace(/\D/g, "");
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : "/contact";
}

/** "18:00" -> "6 pm" */
export function prettyTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const ap = h >= 12 ? "pm" : "am";
  const h12 = h % 12 || 12;
  return m ? `${h12}:${String(m).padStart(2, "0")} ${ap}` : `${h12} ${ap}`;
}

export function pickFlavours(all: Flavour[], ids: string[]): Flavour[] {
  return ids.map((id) => all.find((f) => f.id === id)).filter((f): f is Flavour => !!f && f.active !== false);
}
