"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { getDb, schema } from "@/db";
import { ORDER_STATUSES, REQUEST_STATUSES, type OrderStatus, type ProductImage, type QuoteLine, type ShopSettings, type SizeOption } from "@/db/schema";
import { checkCredentials, createSession, destroySession, requireAdmin } from "@/lib/auth";
import { saveImage } from "@/lib/storage";
import { getSettings } from "@/lib/queries";
import { OCCASIONS } from "@/lib/data";

function parseList(json: string): string[] {
  try {
    const v = JSON.parse(json || "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

type Result = { ok: true; message?: string } | { ok: false; error: string };

/* ---------------------------------------------------------------- Auth */

export async function login(_prev: { error: string } | null, form: FormData): Promise<{ error: string } | null> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  // small delay makes password guessing slower
  await new Promise((r) => setTimeout(r, 400));
  if (!checkCredentials(email, password)) return { error: "That email and password don’t match." };
  await createSession(email);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

/* ---------------------------------------------------------------- Orders */

export async function setOrderStatus(code: string, status: OrderStatus): Promise<Result> {
  await requireAdmin();
  if (!ORDER_STATUSES.includes(status)) return { ok: false, error: "Unknown status" };
  const db = await getDb();
  await db.update(schema.orders).set({ status }).where(eq(schema.orders.code, code));
  refresh();
  return { ok: true };
}

export async function setOrderPaid(code: string, paid: boolean): Promise<Result> {
  await requireAdmin();
  const db = await getDb();
  await db.update(schema.orders).set({ paid }).where(eq(schema.orders.code, code));
  refresh();
  return { ok: true };
}

/* ---------------------------------------------------------------- Custom requests */

export async function sendQuote(
  code: string,
  input: { lines: QuoteLine[]; delivery: number; advancePercent: number; validHours: number; message: string },
): Promise<Result> {
  await requireAdmin();
  const lines = (input.lines ?? [])
    .map((l) => ({ label: String(l.label).trim().slice(0, 80), amount: Math.max(0, Math.round(Number(l.amount) || 0)) }))
    .filter((l) => l.label && l.amount > 0);
  if (!lines.length) return { ok: false, error: "Add at least one line with a price" };
  const delivery = 0; // pickup only
  const advancePercent = Math.min(100, Math.max(0, Math.round(Number(input.advancePercent) || 0)));
  const validHours = Math.min(24 * 14, Math.max(1, Math.round(Number(input.validHours) || 48)));
  const total = lines.reduce((s, l) => s + l.amount, 0) + delivery;
  const db = await getDb();
  await db
    .update(schema.customRequests)
    .set({
      status: "Quote sent",
      quote: { lines, delivery, total, advancePercent, validHours, message: String(input.message ?? "").slice(0, 1000), sentAt: new Date().toISOString() },
    })
    .where(eq(schema.customRequests.code, code));
  refresh();
  return { ok: true, message: "Quote sent" };
}

export async function setRequestStatus(code: string, status: (typeof REQUEST_STATUSES)[number]): Promise<Result> {
  await requireAdmin();
  if (!REQUEST_STATUSES.includes(status)) return { ok: false, error: "Unknown status" };
  const db = await getDb();
  await db.update(schema.customRequests).set({ status }).where(eq(schema.customRequests.code, code));
  refresh();
  return { ok: true };
}

/* ---------------------------------------------------------------- Products */

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);

export async function saveProduct(form: FormData): Promise<Result & { slug?: string }> {
  await requireAdmin();
  const db = await getDb();
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const existingSlug = get("existingSlug");
  const name = get("name").slice(0, 80);
  if (name.length < 2) return { ok: false, error: "Give the product a name" };
  const category = get("category") === "brownies" ? "brownies" : "cakes";

  let sizes: SizeOption[];
  let keep: ProductImage[];
  let flavourIds: string[];
  try {
    sizes = (JSON.parse(get("sizes") || "[]") as SizeOption[])
      .map((s, i) => ({
        id: s.id || `${slugify(s.label) || "size"}-${i}`,
        label: String(s.label).trim().slice(0, 20),
        price: Math.max(0, Math.round(Number(s.price) || 0)),
        serves: s.serves ? String(s.serves).slice(0, 40) : undefined,
        available: s.available !== false,
      }))
      .filter((s) => s.label && s.price > 0);
    keep = JSON.parse(get("keepImages") || "[]") as ProductImage[];
    flavourIds = (JSON.parse(get("flavourIds") || "[]") as string[]).map(String);
  } catch {
    return { ok: false, error: "Something in the form was invalid, please reload and try again" };
  }
  if (!sizes.length) return { ok: false, error: "Add at least one size with a price" };
  const ids = new Set<string>();
  for (const s of sizes) {
    if (ids.has(s.id)) s.id = `${s.id}-${ids.size}`;
    ids.add(s.id);
  }

  const files = form.getAll("newImages").filter((f): f is File => f instanceof File && f.size > 0);
  let uploaded: ProductImage[] = [];
  try {
    uploaded = (await Promise.all(files.map((f) => saveImage(f, "products")))).map((src) => ({ src }));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Upload failed" };
  }
  const images = [...keep.filter((i) => typeof i?.src === "string"), ...uploaded].slice(0, 8);
  if (!images.length) return { ok: false, error: "Add at least one photo" };

  const mixUpTo = category === "brownies" && get("mixUpTo") ? Math.max(0, Number(get("mixUpTo")) || 0) || null : null;
  const values = {
    name,
    category: category as "cakes" | "brownies",
    short: get("short").slice(0, 120),
    description: get("description").slice(0, 1500),
    badge: get("badge").slice(0, 24) || null,
    images,
    sizes,
    flavourIds,
    egglessPrice: null,
    occasions: category === "cakes" ? parseList(get("occasions")).filter((o) => OCCASIONS.some((x) => x.id === o)) : [],
    messageOnCake: get("messageOnCake") === "true",
    mixUpTo,
    active: get("active") !== "false",
    sort: Number(get("sort")) || 0,
  };

  let slug = existingSlug;
  if (existingSlug) {
    await db.update(schema.products).set(values).where(eq(schema.products.slug, existingSlug));
  } else {
    const base = slugify(name) || "product";
    slug = base;
    for (let i = 2; i < 50; i++) {
      const [taken] = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.slug, slug)).limit(1);
      if (!taken) break;
      slug = `${base}-${i}`;
    }
    await db.insert(schema.products).values({ ...values, slug });
  }
  updateTag("products");
  return { ok: true, slug, message: "Saved" };
}

export async function setProductActive(slug: string, active: boolean): Promise<Result> {
  await requireAdmin();
  const db = await getDb();
  await db.update(schema.products).set({ active }).where(eq(schema.products.slug, slug));
  updateTag("products");
  return { ok: true };
}

export async function deleteProduct(slug: string): Promise<Result> {
  await requireAdmin();
  const db = await getDb();
  await db.delete(schema.products).where(eq(schema.products.slug, slug));
  updateTag("products");
  redirect("/admin/products");
}

/* ---------------------------------------------------------------- Flavours */

export async function saveFlavour(form: FormData): Promise<Result> {
  await requireAdmin();
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const name = get("name").slice(0, 40);
  if (name.length < 2) return { ok: false, error: "Flavour needs a name" };
  const kind = get("kind") === "brownie" ? "brownie" : "cake";
  const swatch = /^#[0-9a-fA-F]{6}$/.test(get("swatch")) ? get("swatch") : "#EADBBE";
  const values = { name, kind: kind as "cake" | "brownie", note: get("note").slice(0, 60), tag: ["Seasonal", "Signature"].includes(get("tag")) ? get("tag") : "", surcharge: Math.max(0, Number(get("surcharge")) || 0), swatch, active: get("active") !== "false", sort: Number(get("sort")) || 0 };
  const db = await getDb();
  const id = get("id");
  if (id) await db.update(schema.flavours).set(values).where(eq(schema.flavours.id, id));
  else {
    let newId = slugify(name) || "flavour";
    if (kind === "brownie") newId += "-b";
    const [taken] = await db.select({ id: schema.flavours.id }).from(schema.flavours).where(eq(schema.flavours.id, newId)).limit(1);
    if (taken) newId += `-${Date.now().toString(36).slice(-4)}`;
    await db.insert(schema.flavours).values({ ...values, id: newId });
  }
  updateTag("flavours");
  return { ok: true, message: "Saved" };
}

/* ---------------------------------------------------------------- Availability */

export async function saveDay(date: string, input: { closed: boolean; cakeLimit: number | null; customAllowed: boolean; note: string }): Promise<Result> {
  await requireAdmin();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: "Bad date" };
  const settings = await getSettings();
  const limit = input.cakeLimit == null || Number.isNaN(Number(input.cakeLimit)) ? null : Math.max(0, Math.round(Number(input.cakeLimit)));
  const db = await getDb();
  const isDefault = !input.closed && (limit == null || limit === settings.dailyCakeLimit) && input.customAllowed && !input.note.trim();
  if (isDefault) await db.delete(schema.availability).where(eq(schema.availability.date, date));
  else
    await db
      .insert(schema.availability)
      .values({ date, closed: input.closed, cakeLimit: limit, customAllowed: input.customAllowed, note: input.note.slice(0, 120) })
      .onConflictDoUpdate({ target: schema.availability.date, set: { closed: input.closed, cakeLimit: limit, customAllowed: input.customAllowed, note: input.note.slice(0, 120) } });
  refresh();
  return { ok: true, message: "Saved" };
}

export async function closeRange(from: string, to: string, note: string): Promise<Result> {
  await requireAdmin();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) return { ok: false, error: "Pick a valid date range" };
  const db = await getDb();
  const rows = [];
  for (let d = new Date(from + "T00:00:00Z"); d.toISOString().slice(0, 10) <= to && rows.length < 92; d.setUTCDate(d.getUTCDate() + 1)) {
    rows.push({ date: d.toISOString().slice(0, 10), closed: true, customAllowed: false, note: note.slice(0, 120) });
  }
  for (const r of rows)
    await db.insert(schema.availability).values(r).onConflictDoUpdate({ target: schema.availability.date, set: { closed: true, customAllowed: false, note: r.note } });
  refresh();
  return { ok: true, message: `Closed ${rows.length} day${rows.length === 1 ? "" : "s"}` };
}

/* ---------------------------------------------------------------- Settings */

export async function setTakingOrders(on: boolean): Promise<Result> {
  await requireAdmin();
  const current = await getSettings();
  const db = await getDb();
  await db.insert(schema.settings).values({ id: 1, data: { ...current, takingOrders: on } }).onConflictDoUpdate({ target: schema.settings.id, set: { data: { ...current, takingOrders: on } } });
  updateTag("settings");
  return { ok: true };
}

export async function saveSettings(form: FormData): Promise<Result> {
  await requireAdmin();
  const current = await getSettings();
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const num = (k: string, min: number, max: number, fallback: number) => {
    const n = Number(get(k));
    return Number.isFinite(n) && get(k) !== "" ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
  };
  const slots = get("slots")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);
  const data: ShopSettings = {
    ...current,
    takingOrders: get("takingOrders") === "true",
    orderNoticeDays: num("orderNoticeDays", 1, 30, current.orderNoticeDays ?? 1),
    customNoticeDays: num("customNoticeDays", 0, 60, current.customNoticeDays),
    customMinLb: num("customMinLb", 1, 20, current.customMinLb),
    quoteHours: num("quoteHours", 1, 168, current.quoteHours),
    advancePercent: num("advancePercent", 0, 100, current.advancePercent),
    dailyCakeLimit: num("dailyCakeLimit", 0, 500, current.dailyCakeLimit),
    whatsappNumber: get("whatsappNumber").replace(/\D/g, "").slice(0, 15),
    phone: get("phone").slice(0, 30),
    notifyEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get("notifyEmail")) ? get("notifyEmail").slice(0, 120) : "",
    instagram: get("instagram").slice(0, 100),
    hours: get("hours").slice(0, 80) || current.hours,
    pickupAddress: get("pickupAddress").slice(0, 200),
    bankDetails: get("bankDetails").slice(0, 500),
    slots: slots.length ? slots : current.slots,
  };
  const db = await getDb();
  await db.insert(schema.settings).values({ id: 1, data }).onConflictDoUpdate({ target: schema.settings.id, set: { data } });
  updateTag("settings");
  return { ok: true, message: "Settings saved" };
}
