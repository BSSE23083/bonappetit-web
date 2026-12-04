import { boolean, integer, jsonb, pgTable, serial, text, timestamp, index } from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------
   Shared JSON shapes
------------------------------------------------------------------- */
export type ProductImage = { src: string; position?: string; zoom?: number };
export type SizeOption = { id: string; label: string; price: number; serves?: string; available?: boolean };

/** A line in an order, frozen at the moment the order was placed. */
export type OrderLine = {
  slug: string;
  name: string;
  category: "cakes" | "brownies";
  image: ProductImage;
  sizeId: string;
  sizeLabel: string;
  flavour?: string; // display text, e.g. "London Chocolate"
  message?: string;
  unitPrice: number;
  qty: number;
};

export type QuoteLine = { label: string; amount: number };
export type Quote = {
  lines: QuoteLine[];
  delivery: number;
  total: number;
  advancePercent: number;
  validHours: number;
  message: string;
  sentAt: string; // ISO
};

export type ShopSettings = {
  takingOrders: boolean;
  /** days of notice for regular orders (1 = earliest pickup is tomorrow) */
  orderNoticeDays: number;
  customNoticeDays: number;
  customMinLb: number;
  quoteHours: number;
  advancePercent: number;
  dailyCakeLimit: number;
  /** order alerts and the customer WhatsApp button go to this number (digits with country code) */
  whatsappNumber: string;
  /** order alerts are emailed here */
  notifyEmail: string;
  phone: string;
  instagram: string;
  hours: string;
  pickupAddress: string;
  bankDetails: string;
  slots: string[];
  /** starter-catalogue version this database was last upgraded to */
  catalogVersion?: number;
};

/* ------------------------------------------------------------------
   Tables
------------------------------------------------------------------- */
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").$type<"cakes" | "brownies">().notNull(),
  short: text("short").notNull().default(""),
  description: text("description").notNull().default(""),
  badge: text("badge"),
  images: jsonb("images").$type<ProductImage[]>().notNull().default([]),
  sizes: jsonb("sizes").$type<SizeOption[]>().notNull().default([]),
  flavourIds: jsonb("flavour_ids").$type<string[]>().notNull().default([]),
  /** occasion ids, see OCCASIONS in src/lib/data.ts */
  occasions: jsonb("occasions").$type<string[]>().notNull().default([]),
  /** legacy column, no longer used */
  egglessPrice: integer("eggless_price"),
  messageOnCake: boolean("message_on_cake").notNull().default(false),
  /** brownie boxes: max number of flavours to mix (null = not a box) */
  mixUpTo: integer("mix_up_to"),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const flavours = pgTable("flavours", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  note: text("note").notNull().default(""),
  surcharge: integer("surcharge").notNull().default(0),
  swatch: text("swatch").notNull().default("#EADBBE"),
  /** "" (classic), "Seasonal" or "Signature" */
  tag: text("tag").notNull().default(""),
  kind: text("kind").$type<"cake" | "brownie">().notNull(),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  data: jsonb("data").$type<ShopSettings>().notNull(),
});

/** Per-day overrides. Days without a row use the defaults in settings. */
export const availability = pgTable("availability", {
  date: text("date").primaryKey(), // yyyy-mm-dd
  closed: boolean("closed").notNull().default(false),
  cakeLimit: integer("cake_limit"),
  customAllowed: boolean("custom_allowed").notNull().default(true),
  note: text("note").notNull().default(""),
});

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    /** always "pickup" now; "delivery" only on old orders */
    method: text("method").$type<"delivery" | "pickup">().notNull().default("pickup"),
    address: text("address"),
    date: text("date").notNull(), // yyyy-mm-dd
    slot: text("slot").notNull(),
    payment: text("payment").$type<"cod" | "bank">().notNull(),
    paid: boolean("paid").notNull().default(false),
    status: text("status").$type<OrderStatus>().notNull().default("Placed"),
    notes: text("notes").notNull().default(""),
    lines: jsonb("lines").$type<OrderLine[]>().notNull(),
    cakeCount: integer("cake_count").notNull().default(0),
    subtotal: integer("subtotal").notNull(),
    delivery: integer("delivery").notNull(),
    total: integer("total").notNull(),
  },
  (t) => [index("orders_date_idx").on(t.date), index("orders_status_idx").on(t.status)],
);

export const customRequests = pgTable(
  "custom_requests",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    status: text("status").$type<RequestStatus>().notNull().default("Quote pending"),
    name: text("name").notNull().default(""),
    phone: text("phone").notNull(),
    occasion: text("occasion").notNull(),
    notes: text("notes").notNull().default(""),
    size: text("size").notNull(),
    tiers: text("tiers").notNull(),
    flavour: text("flavour").notNull(),
    /** legacy column, no longer used */
    eggless: boolean("eggless").notNull().default(false),
    date: text("date").notNull(),
    message: text("message").notNull().default(""),
    budget: text("budget"),
    photos: jsonb("photos").$type<string[]>().notNull().default([]),
    quote: jsonb("quote").$type<Quote>(),
  },
  (t) => [index("requests_status_idx").on(t.status)],
);

export const ORDER_STATUSES = ["Placed", "Confirmed", "Baking", "Ready", "Picked up", "Cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const REQUEST_STATUSES = ["Quote pending", "Quote sent", "Accepted", "Declined", "Cancelled"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export type ProductRow = typeof products.$inferSelect;
export type FlavourRow = typeof flavours.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type RequestRow = typeof customRequests.$inferSelect;
