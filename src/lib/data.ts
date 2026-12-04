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
  occasions: string[];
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
  /** "" (classic), "Seasonal" or "Signature" */
  tag: string;
  kind: "cake" | "brownie";
  active?: boolean;
};

/** Occasions shown on the home page and as filters on the cakes page. */
export const OCCASIONS = [
  { id: "birthday", label: "Birthday", short: "Birthday", note: "Bright, fun and full of colour", image: "/images/cakes/cherry-blossom-cake.jpg" },
  { id: "wedding", label: "Wedding & Nikkah", short: "Wedding", note: "Tiered, floral and elegant", image: "/images/cakes/garden-bloom-wedding-cake.jpg" },
  { id: "anniversary", label: "Anniversary & Love", short: "Anniversary", note: "Hearts, vintage piping, love notes", image: "/images/cakes/vintage-heart-cake.jpg" },
  { id: "baby", label: "Baby shower & Gender reveal", short: "Baby shower", note: "Pink or blue? Keep them guessing", image: "/images/cakes/gender-reveal-cake.jpg" },
  { id: "kids", label: "Kids", short: "Kids", note: "Superheroes, doodles and names", image: "/images/cakes/sooperman-cake.jpg" },
  { id: "congrats", label: "Congratulations", short: "Congrats", note: "Graduations, promotions, every win", image: "/images/cakes/chocolate-loaded-cake.jpg" },
] as const;
export type OccasionId = (typeof OCCASIONS)[number]["id"];

/** Starting price of a plain cake by weight (lb). Used for custom-cake budgets. */
export const BASE_CAKE_PRICE: Record<number, number> = { 1: 2700, 2: 5400, 3: 7800, 4: 10400, 5: 13000, 6: 15600, 7: 18200, 8: 20800 };
export const baseCakePrice = (lb: number) => BASE_CAKE_PRICE[lb] ?? Math.round(lb * 2600);

export const CUSTOM_GALLERY = [
  "/images/cakes/white-elegance-cake.jpg",
  "/images/cakes/doodle-cake.jpg",
  "/images/cakes/lily-cake.jpg",
  "/images/cakes/tulip-cake.jpg",
  "/images/cakes/pearl-cascade-cake.jpg",
  "/images/cakes/rose-lace-wedding-cake.jpg",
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
