import { eq, inArray, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import type { ShopSettings, SizeOption } from "./schema";
import { baseCakePrice } from "../lib/data";

/**
 * Starter content, inserted only when the database is empty.
 * Prices come from the Bon Appétit price list (Dec 2026); change them any time in Admin › Products.
 */
/** Bump when the starter catalogue changes; older databases are upgraded once by upgradeCatalog(). */
export const CATALOG_VERSION = 4;
/** Version 2 replaced the products and flavours. Version 3 only filled in the Instagram handle. */
const PRODUCTS_VERSION = 2;

export const DEFAULT_SETTINGS: ShopSettings = {
  takingOrders: true,
  orderNoticeDays: 1,
  customNoticeDays: 3,
  customMinLb: 2,
  quoteHours: 24,
  advancePercent: 50,
  dailyCakeLimit: 10,
  whatsappNumber: "923227776944",
  notifyEmail: "",
  phone: "+92 322 7776944",
  instagram: "bonappetit_pk",
  hours: "Open daily, 9 am – 9 pm",
  pickupAddress: "",
  bankDetails: "",
  slots: ["10 am – 12 pm", "12 – 2 pm", "2 – 4 pm", "4 – 6 pm", "6 – 8 pm"],
  catalogVersion: CATALOG_VERSION,
};

const SERVES: Record<number, string> = {
  1: "4–6 people", 2: "8–10 people", 3: "12–15 people", 4: "16–20 people", 5: "20–25 people", 6: "25–30 people", 7: "30–35 people",
};

/**
 * Design price on top of the base cake price (BASE_CAKE_PRICE):
 * a flat amount, an amount per pound, or a fixed amount per size.
 */
type Extra = number | { perLb: number } | Record<number, number>;
const sizes = (extra: Extra = 0, from = 1, to = 3): SizeOption[] => {
  const out: SizeOption[] = [];
  for (let lb = from; lb <= to; lb++) {
    const add = typeof extra === "number" ? extra : "perLb" in extra ? extra.perLb * lb : (extra[lb] ?? 0);
    out.push({ id: `${lb}lb`, label: `${lb} lb`, price: baseCakePrice(lb) + add, serves: SERVES[lb], available: true });
  }
  return out;
};

const CAKE_FLAVOURS = [
  "cookies-and-cream", "vanilla", "butterscotch", "strawberries-and-cream", "classic-pineapple",
  "mango-mania", "black-forest", "london-chocolate", "red-riding-hood", "banoffee",
];

export const FLAVOURS: (typeof schema.flavours.$inferInsert)[] = [
  { id: "cookies-and-cream", name: "Cookies and Cream", note: "Oreo crumbs & cream", surcharge: 0, swatch: "#3B3330", kind: "cake", sort: 1 },
  { id: "vanilla", name: "Vanilla", note: "Classic & light", surcharge: 0, swatch: "#F4E5C2", kind: "cake", sort: 2 },
  { id: "butterscotch", name: "Butterscotch", note: "Caramel crunch", surcharge: 0, swatch: "#D9A35B", kind: "cake", sort: 3 },
  { id: "strawberries-and-cream", name: "Strawberries and Cream", note: "Fresh & fruity", surcharge: 0, swatch: "#E89BA6", kind: "cake", sort: 4 },
  { id: "classic-pineapple", name: "Classic Pineapple", note: "Light & juicy", surcharge: 0, swatch: "#F2D36B", kind: "cake", sort: 5 },
  { id: "mango-mania", name: "Mango Mania", note: "Fresh mango", surcharge: 0, swatch: "#F5B83D", kind: "cake", tag: "Seasonal", sort: 6 },
  { id: "black-forest", name: "Black Forest", note: "Chocolate & cherries", surcharge: 0, swatch: "#4A2430", kind: "cake", tag: "Seasonal", sort: 7 },
  { id: "london-chocolate", name: "London Chocolate", note: "Caramel & chocolate", surcharge: 300, swatch: "#5C3829", kind: "cake", tag: "Signature", sort: 8 },
  { id: "red-riding-hood", name: "Red Riding Hood", note: "Strawberries & chocolate", surcharge: 300, swatch: "#9E2130", kind: "cake", tag: "Signature", sort: 9 },
  { id: "banoffee", name: "Banoffee", note: "Caramel & banana", surcharge: 300, swatch: "#C2874D", kind: "cake", tag: "Signature", sort: 10 },
];

const cake = (
  sort: number,
  slug: string,
  name: string,
  occasions: string[],
  sizeOptions: SizeOption[],
  short: string,
  description: string,
  extra: Partial<typeof schema.products.$inferInsert> = {},
): typeof schema.products.$inferInsert => ({
  slug,
  name,
  category: "cakes",
  images: [{ src: `/images/menu/${slug}.jpg` }],
  sizes: sizeOptions,
  flavourIds: CAKE_FLAVOURS,
  occasions,
  messageOnCake: true,
  short,
  description,
  sort,
  ...extra,
});

export const PRODUCTS: (typeof schema.products.$inferInsert)[] = [
  cake(1, "vintage-heart-cake", "Vintage Heart Cake", ["anniversary", "birthday"], sizes({ perLb: 200 }),
    "Heart-shaped, with pastel lambeth piping",
    "A heart-shaped vintage cake with layers of piped ruffles and pastel lambeth borders, finished with your message.",
    { badge: "Bestseller" }),
  cake(2, "cherry-blossom-cake", "Cherry Blossom Cake", ["birthday"], sizes(100),
    "Hand-piped blossoms in soft pink",
    "Clusters of hand-piped cherry blossoms and scattered petals on a smooth white finish."),
  cake(3, "gender-reveal-cake", "Gender Reveal Cake", ["baby"], sizes(500),
    "Girl or boy? Pink, blue and bows",
    "A playful reveal cake with pink and blue piping, satin bows and a ‘girl or boy’ top. Tell us your message for the board."),
  cake(4, "chocolate-loaded-cake", "Chocolate Loaded Cake", ["congrats", "birthday"], sizes(800),
    "Piled high with chocolate treats",
    "A caramel-toned cake topped with chocolate bars, wafers and cookies. Made for big celebrations."),
  cake(5, "lily-cake", "Lily Cake", ["birthday", "anniversary"], sizes(1000),
    "Lilies and ruffled borders",
    "Soft white buttercream with pink lilies, ruffled borders and your message on the board."),
  cake(6, "babys-breath-cake", "Baby’s Breath Cake", ["wedding", "anniversary"], sizes(1000),
    "Covered in delicate baby’s breath",
    "An all-white cake framed with real-look baby’s breath and pearls. Lovely for nikkahs and anniversaries."),
  cake(7, "white-elegance-cake", "White Elegance Cake", ["wedding", "anniversary"], sizes({ 1: 1000, 2: 1500, 3: 2000 }),
    "Sheer pleated ruffles, all white",
    "Tall sheer ruffles with tiny dried flowers for a clean, modern, all-white look.",
    { badge: "New" }),
  cake(8, "pearl-cascade-cake", "Pearl Cascade Cake", ["wedding", "anniversary"], sizes(1000),
    "Pearls with a baby’s breath cascade",
    "A pearl-studded white cake with a cascade of baby’s breath down one side."),
  cake(9, "tulip-cake", "Tulip Cake", ["birthday"], sizes(0),
    "A tulip bouquet on top",
    "A soft white cake topped with a tiny tulip bouquet and scattered petals."),
  cake(10, "doodle-cake", "Doodle Cake", ["anniversary", "birthday"], sizes(200),
    "Bold red with a hand-drawn doodle",
    "A deep red finish with a hand-drawn line doodle and dates. Tell us what to draw."),
  cake(11, "heart-cake", "Heart Cake", ["birthday", "anniversary"], sizes(100),
    "Red piped heart, your words inside",
    "A heart-shaped cake with a bold red piped border and your message in the middle."),
  cake(12, "maroon-vintage-heart-cake", "Maroon Vintage Heart Cake", ["anniversary", "birthday"], sizes({ perLb: 200 }, 2, 3),
    "Rich maroon, fully piped (from 2 lb)",
    "A tall maroon heart cake covered in vintage piping. Available from 2 lb."),
  cake(13, "oval-cake", "Oval Cake", ["birthday", "anniversary"], sizes(300),
    "Chocolate oval with pink frills",
    "An oval chocolate cake with pink ruffled edges and a piped bouquet on top."),
  cake(14, "sooperman-cake", "Sooperman Cake", ["kids", "birthday"], sizes(0),
    "A cartoon hero for little ones",
    "A clean white cake with a hand-drawn cartoon character and their name. Tell us their favourite."),
  cake(15, "sharing-cake", "Sharing Cake", ["birthday", "congrats"], sizes(0),
    "One cake, a few celebrations",
    "A rectangular cake split into colour blocks, so a few people can share one celebration. Each block gets a date or name."),
  cake(16, "vintage-sharing-cake", "Vintage Sharing Cake", ["birthday"], sizes(0),
    "Round, split into colourful slices",
    "A round vintage cake split into pastel slices, one per birthday, with piped borders."),
  cake(17, "grey-ombre-cake", "Grey Ombre Cake", ["birthday", "congrats"], sizes(0),
    "Soft grey ombre, minimal",
    "A minimal cake with a soft grey ombre and a short message on top."),
  cake(18, "butterfly-whisper-cake", "Butterfly Whisper Cake", ["birthday"], sizes(0),
    "Tiny butterflies and a quote",
    "A dainty white cake with piped pink butterflies, gold accents and a short quote."),
  cake(19, "little-hearts-cake", "Little Hearts Cake", ["anniversary", "birthday"], sizes(200),
    "Red hearts all around",
    "A white cake with little red hearts around the sides and a red top for your message."),
  cake(20, "rose-lace-wedding-cake", "Rose Lace Wedding Cake", ["wedding"], sizes(1500, 4, 6),
    "Two tiers, lace and roses (from 4 lb)",
    "A two-tier peach cake with gold lace detail and fresh roses. Available from 4 lb."),
  cake(21, "garden-bloom-wedding-cake", "Garden Bloom Wedding Cake", ["wedding"], sizes(3000, 5, 7),
    "Tall tiers with cascading blooms (from 5 lb)",
    "A tall tiered cake in sage and white with a cascade of roses and blooms. Available from 5 lb."),
  {
    slug: "walnut-cranberry-brownies",
    name: "Walnut & Cranberry Brownies",
    category: "brownies",
    images: [{ src: "/images/brownies/walnut-cranberry-brownies.jpg" }],
    badge: "New",
    short: "Box of 9 fudgy brownies",
    description: "Fudgy chocolate brownies loaded with toasted walnuts and tangy cranberries. Nine pieces in a box.",
    sizes: [{ id: "box9", label: "Box of 9", price: 3000, available: true }],
    flavourIds: [],
    occasions: [],
    sort: 40,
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

/**
 * One-time upgrade for databases created with an older starter catalogue:
 * replaces products and flavours with the current ones, fills in new settings
 * (keeping the shop owner’s own values) and renames retired order statuses.
 * Orders and custom requests are kept.
 */
export async function upgradeCatalog(db: AnyDb) {
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  const version = row?.data.catalogVersion ?? 1;
  if (!row || version >= CATALOG_VERSION) return false;
  const old = row.data as ShopSettings & Record<string, unknown>;
  const { orderCutoff: _c, deliveryFee: _d, freeDeliveryOver: _f, ...kept } = old;
  void _c; void _d; void _f;
  const data: ShopSettings = { ...DEFAULT_SETTINGS, ...kept, catalogVersion: CATALOG_VERSION };
  if (!data.whatsappNumber) data.whatsappNumber = DEFAULT_SETTINGS.whatsappNumber;
  if (!data.phone) data.phone = DEFAULT_SETTINGS.phone;
  if (!data.instagram) data.instagram = DEFAULT_SETTINGS.instagram;
  if (version >= PRODUCTS_VERSION) {
    await db.transaction(async (tx) => {
      // v4: cake photos moved from /images/cakes to /images/menu (fresh names so
      // browsers and CDNs drop the old copies that still had a green frame).
      const rows = await tx.select({ id: schema.products.id, images: schema.products.images }).from(schema.products);
      for (const r of rows) {
        const images = r.images.map((im) => ({ ...im, src: im.src.replace(/^\/images\/cakes\//, "/images/menu/") }));
        if (images.some((im, i) => im.src !== r.images[i].src)) {
          await tx.update(schema.products).set({ images }).where(eq(schema.products.id, r.id));
        }
      }
      await tx.update(schema.settings).set({ data }).where(eq(schema.settings.id, 1));
    });
    return true;
  }
  await db.transaction(async (tx) => {
    await tx.delete(schema.products);
    await tx.delete(schema.flavours);
    await tx.insert(schema.flavours).values(FLAVOURS);
    await tx.insert(schema.products).values(PRODUCTS);
    await tx.update(schema.settings).set({ data }).where(eq(schema.settings.id, 1));
    await tx.update(schema.orders).set({ status: "Ready" }).where(inArray(schema.orders.status, ["Out for delivery" as never]));
    await tx.update(schema.orders).set({ status: "Picked up" }).where(inArray(schema.orders.status, ["Delivered" as never]));
  });
  return true;
}
