import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import type { ShopSettings, SizeOption } from "./schema";

/**
 * Starter content, inserted only when the database is empty.
 * Prices are placeholders: change them in Admin › Products.
 */
export const DEFAULT_SETTINGS: ShopSettings = {
  takingOrders: true,
  orderCutoff: "18:00",
  customNoticeDays: 3,
  customMinLb: 2,
  quoteHours: 24,
  advancePercent: 50,
  deliveryFee: 250,
  freeDeliveryOver: 6000,
  dailyCakeLimit: 10,
  whatsappNumber: "",
  phone: "",
  instagram: "",
  hours: "Open daily, 9 am – 9 pm",
  pickupAddress: "",
  bankDetails: "",
  slots: ["10 am – 12 pm", "12 – 2 pm", "2 – 4 pm", "4 – 6 pm", "6 – 8 pm"],
};

const cakeSizes = (base: number, from = 1, to = 4): SizeOption[] => {
  const serves: Record<number, string> = { 1: "4–6 people", 2: "8–10 people", 3: "12–15 people", 4: "16–20 people" };
  const out: SizeOption[] = [];
  for (let lb = from; lb <= to; lb++) {
    const price = Math.round((base + (lb - 1) * base * 0.78) / 50) * 50;
    out.push({ id: `${lb}lb`, label: `${lb} lb`, price, serves: serves[lb], available: true });
  }
  return out;
};

const CAKE_FLAVOURS = ["vanilla-bean", "chocolate-fudge", "red-velvet", "lotus-biscoff"];
const BROWNIE_FLAVOURS = ["classic-fudge", "nutella-swirl", "lotus-biscoff-b", "walnut"];

const FLAVOURS: (typeof schema.flavours.$inferInsert)[] = [
  { id: "vanilla-bean", name: "Vanilla Bean", note: "Classic & light", surcharge: 0, swatch: "#F4E5C2", kind: "cake", sort: 1 },
  { id: "chocolate-fudge", name: "Chocolate Fudge", note: "Most loved", surcharge: 0, swatch: "#5C3829", kind: "cake", sort: 2 },
  { id: "red-velvet", name: "Red Velvet", note: "Cream cheese frosting", surcharge: 200, swatch: "#9E2130", kind: "cake", sort: 3 },
  { id: "lotus-biscoff", name: "Lotus Biscoff", note: "Caramel biscuit", surcharge: 300, swatch: "#C2874D", kind: "cake", sort: 4 },
  { id: "classic-fudge", name: "Classic Fudge", note: "Rich & gooey", surcharge: 0, swatch: "#4A2B1F", kind: "brownie", sort: 1 },
  { id: "nutella-swirl", name: "Nutella Swirl", note: "Hazelnut chocolate", surcharge: 0, swatch: "#7A4A2E", kind: "brownie", sort: 2 },
  { id: "lotus-biscoff-b", name: "Lotus Biscoff", note: "Caramel biscuit", surcharge: 0, swatch: "#C2874D", kind: "brownie", sort: 3 },
  { id: "walnut", name: "Walnut", note: "Toasted walnuts", surcharge: 0, swatch: "#8A6A4A", kind: "brownie", sort: 4 },
];

const cake = (
  sort: number,
  slug: string,
  name: string,
  image: string,
  base: number,
  short: string,
  description: string,
  extra: Partial<typeof schema.products.$inferInsert> = {},
): typeof schema.products.$inferInsert => ({
  slug,
  name,
  category: "cakes",
  images: [{ src: image }],
  sizes: cakeSizes(base),
  flavourIds: CAKE_FLAVOURS,
  egglessPrice: 200,
  messageOnCake: true,
  short,
  description,
  sort,
  ...extra,
});

const PRODUCTS: (typeof schema.products.$inferInsert)[] = [
  cake(1, "bow-ribbon-cake", "Bow & Ribbon Cake", "/images/bow-ribbon.jpg", 1800, "Satin bow, ribbons and your message",
    "Smooth buttercream finish with a hand-tied satin bow and ribbons, and your message piped on top. Available in every flavour and size.",
    { badge: "Bestseller", images: [{ src: "/images/bow-ribbon.jpg" }, { src: "/images/pearl-lace.jpg" }, { src: "/images/rosette-bloom.jpg" }] }),
  cake(2, "pastel-number-cake", "Pastel Number Cake", "/images/pastel-number.jpg", 1900, "Pastel lettering for milestones",
    "A clean pastel base with piped numbers and dates, perfect for birthdays, anniversaries and milestones."),
  cake(3, "pearl-lace-cake", "Pearl Lace Cake", "/images/pearl-lace.jpg", 2100, "Delicate piped lace and pearls",
    "Hand-piped lace borders and sugar pearls on a soft white buttercream. Elegant for showers and engagements.",
    { badge: "New", sizes: cakeSizes(2100, 1, 3) }),
  cake(4, "rosette-bloom-cake", "Rosette Bloom Cake", "/images/rosette-bloom.jpg", 1850, "Buttercream rosettes in blush tones",
    "Clusters of buttercream rosettes in blush and cream with a handwritten message.", { sizes: cakeSizes(1850, 1, 3) }),
  cake(5, "red-doodle-cake", "Red Doodle Cake", "/images/red-doodle.jpg", 1950, "Bold red with hand-drawn doodles",
    "A striking red buttercream finish with playful hand-drawn line doodles. Personalise it with a name or date."),
  cake(6, "blush-bouquet-cake", "Blush Bouquet Cake", "/images/blush-bouquet.jpg", 2000, "A cascade of blush florals",
    "Buttercream florals cascading down one side in soft blush shades. Our most requested design for mothers and brides.",
    { badge: "Eggless option", sizes: cakeSizes(2000, 1, 3) }),
  cake(7, "love-note-cake", "Love Note Cake", "/images/love-note.jpg", 1900, "Handwritten notes all over",
    "Little handwritten love notes piped across a creamy finish. Sweet for anniversaries and surprises."),
  cake(8, "pleated-ruffle-cake", "Pleated Ruffle Cake", "/images/hero-ruffle.jpg", 2300, "Soft pleated ruffles, all white",
    "Layers of soft pleated buttercream ruffles for a timeless all-white look.", { sizes: cakeSizes(2300, 2, 4) }),
  {
    slug: "signature-brownie-box",
    name: "Signature Brownie Box",
    category: "brownies",
    images: [{ src: "/images/brownie-box.png" }],
    badge: "Bestseller",
    short: "Mix up to 3 flavours",
    description: "Fudgy brownies packed in our signature green box. Pick a box size and mix up to three flavours.",
    sizes: [
      { id: "4pcs", label: "4 pcs", price: 1200, available: true },
      { id: "6pcs", label: "6 pcs", price: 1750, available: true },
      { id: "12pcs", label: "12 pcs", price: 3300, available: true },
    ],
    flavourIds: BROWNIE_FLAVOURS,
    mixUpTo: 3,
    sort: 20,
  },
  {
    slug: "fudge-brownie-square",
    name: "Fudge Brownie Square",
    category: "brownies",
    images: [{ src: "/images/brownie-box.png", position: "58% 68%", zoom: 3.2 }],
    short: "A single, gooey square",
    description: "One thick, gooey brownie square. Order a few for a quick treat.",
    sizes: [{ id: "1pc", label: "1 pc", price: 250, available: true }],
    flavourIds: BROWNIE_FLAVOURS,
    sort: 21,
  },
  {
    slug: "cookie-brownie",
    name: "Cookie Brownie",
    category: "brownies",
    images: [{ src: "/images/brownie-box.png", position: "38% 82%", zoom: 3.2 }],
    badge: "New",
    short: "Crackly top, chewy middle",
    description: "Half cookie, half brownie with a crackly top and a chewy middle.",
    sizes: [{ id: "1pc", label: "1 pc", price: 280, available: true }],
    flavourIds: ["classic-fudge", "nutella-swirl"],
    sort: 22,
  },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDb = PgDatabase<PgQueryResultHKT, typeof schema, any>;

export async function seedIfEmpty(db: AnyDb) {
  const existing = await db.select({ n: sql<number>`count(*)::int` }).from(schema.settings);
  if ((existing[0]?.n ?? 0) > 0) return false;
  await db.insert(schema.settings).values({ id: 1, data: DEFAULT_SETTINGS }).onConflictDoNothing();
  await db.insert(schema.flavours).values(FLAVOURS).onConflictDoNothing();
  await db.insert(schema.products).values(PRODUCTS).onConflictDoNothing();
  return true;
}
