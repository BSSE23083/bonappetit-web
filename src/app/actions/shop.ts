"use server";

import { and, eq, inArray } from "drizzle-orm";
import { after } from "next/server";
import { getDb, schema } from "@/db";
import type { OrderLine, OrderStatus, RequestStatus } from "@/db/schema";
import { getDays, type DayInfo } from "@/lib/availability";
import { makeCode, normalizeCode, normalizePhone } from "@/lib/codes";
import { addDays, earliestCustomDate, earliestOrderDate } from "@/lib/dates";
import { priceLine, type LineInput } from "@/lib/pricing";
import { parsePkMobile, PK_MOBILE_ERROR } from "@/lib/phone";
import { adminLink, alertBakery } from "@/lib/notify";
import { orderAlertText, requestAlertText } from "@/lib/order-message";
import { getFlavours, getProducts, getSettings } from "@/lib/queries";
import { saveImage } from "@/lib/storage";
import { baseCakePrice, CUSTOM_GALLERY } from "@/lib/data";

type Fail = { ok: false; error: string };

/* ---------------------------------------------------------------- Checkout */

export async function getCheckoutDays(): Promise<{ earliest: string; takingOrders: boolean; days: DayInfo[] }> {
  const settings = await getSettings();
  const earliest = earliestOrderDate(settings.orderNoticeDays);
  const days = await getDays(earliest, addDays(earliest, 13), settings);
  return { earliest, takingOrders: settings.takingOrders, days };
}

export type PlaceOrderInput = {
  name: string;
  phone: string;
  date: string;
  slot: string;
  payment: "cod" | "bank";
  notes?: string;
  lines: LineInput[];
};

export async function placeOrder(input: PlaceOrderInput): Promise<{ ok: true; code: string } | Fail> {
  const settings = await getSettings();
  if (!settings.takingOrders) return { ok: false, error: "We’re not taking new orders right now. Please check back soon." };

  const name = (input.name ?? "").trim().slice(0, 80);
  const phone = parsePkMobile(input.phone ?? "");
  if (name.length < 2) return { ok: false, error: "Please enter your name" };
  if (!phone) return { ok: false, error: PK_MOBILE_ERROR };
  if (input.payment !== "cod" && input.payment !== "bank") return { ok: false, error: "Choose a payment method" };
  if (!settings.slots.includes(input.slot)) return { ok: false, error: "Choose a time slot" };
  if (!Array.isArray(input.lines) || input.lines.length === 0 || input.lines.length > 30) return { ok: false, error: "Your cart is empty" };

  // Re-price every line from the database.
  const [products, flavours] = await Promise.all([getProducts(), getFlavours()]);
  const lines: OrderLine[] = [];
  let cakes = 0;
  for (const li of input.lines) {
    const product = products.find((p) => p.slug === li.slug);
    if (!product) return { ok: false, error: "An item in your cart is no longer available" };
    const priced = priceLine(product, flavours, li);
    if (!priced.ok) return priced;
    lines.push(priced.line);
    cakes += priced.cakes;
  }

  // Date and capacity.
  const earliest = earliestOrderDate(settings.orderNoticeDays);
  if (!input.date || input.date < earliest) return { ok: false, error: "Orders need at least a day. Please pick tomorrow or later." };
  const [day] = await getDays(input.date, input.date, settings);
  if (day.closed) return { ok: false, error: "We’re closed on that date. Please pick another day." };
  if (cakes > 0 && day.booked + cakes > day.limit) return { ok: false, error: "That day is fully booked for cakes. Please pick another day." };

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const notes = (input.notes ?? "").trim().slice(0, 500);

  const db = await getDb();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCode("BA");
    try {
      await db.insert(schema.orders).values({
        code,
        customerName: name,
        phone,
        method: "pickup",
        address: null,
        date: input.date,
        slot: input.slot,
        payment: input.payment,
        notes,
        lines,
        cakeCount: cakes,
        subtotal,
        delivery: 0,
        total: subtotal,
      });
      const order = { code, customerName: name, phone, date: input.date, slot: input.slot, payment: input.payment, notes, lines, total: subtotal };
      after(() => alertBakery(settings, `New order #${code} · ${name}`, orderAlertText(order, adminLink(`/admin/orders/${code}`))));
      return { ok: true, code };
    } catch (e) {
      if (!String(e).includes("unique")) throw e;
    }
  }
  return { ok: false, error: "Something went wrong, please try again" };
}

/* ---------------------------------------------------------------- Orders lookup */

export type OrderSummary = {
  code: string;
  createdAt: string;
  status: OrderStatus;
  method: "delivery" | "pickup";
  date: string;
  slot: string;
  total: number;
  lines: OrderLine[];
};

export async function getOrderSummaries(codes: string[]): Promise<OrderSummary[]> {
  const clean = [...new Set((codes ?? []).map(normalizeCode))].filter((c) => /^BA-[A-Z0-9]{5}$/.test(c)).slice(0, 50);
  if (!clean.length) return [];
  const db = await getDb();
  const rows = await db.select().from(schema.orders).where(inArray(schema.orders.code, clean));
  return rows
    .sort((a, b) => +b.createdAt - +a.createdAt)
    .map((o) => ({ code: o.code, createdAt: o.createdAt.toISOString(), status: o.status, method: o.method, date: o.date, slot: o.slot, total: o.total, lines: o.lines }));
}

/** "Track an order": the order code plus the last 4 digits of the phone used. */
export async function findOrder(code: string, phoneLast4: string): Promise<{ ok: true; code: string } | Fail> {
  const c = normalizeCode(code);
  const last4 = normalizePhone(phoneLast4).slice(-4);
  if (!/^(BA|CR)-[A-Z0-9]{5}$/.test(c) || last4.length !== 4) return { ok: false, error: "Check the code and the last 4 digits of your phone" };
  const db = await getDb();
  const table = c.startsWith("BA") ? schema.orders : schema.customRequests;
  const [row] = await db.select({ phone: table.phone }).from(table).where(eq(table.code, c)).limit(1);
  if (!row || !row.phone.endsWith(last4)) return { ok: false, error: "We couldn’t find that order. Check the code and phone number." };
  return { ok: true, code: c };
}

/* ---------------------------------------------------------------- Custom requests */

export async function getCustomInfo() {
  const settings = await getSettings();
  return { earliest: earliestCustomDate(settings.customNoticeDays), minLb: settings.customMinLb, quoteHours: settings.quoteHours, whatsappNumber: settings.whatsappNumber };
}

export async function submitCustomRequest(form: FormData): Promise<{ ok: true; code: string } | Fail> {
  const settings = await getSettings();
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const phone = parsePkMobile(get("phone"));
  const date = get("date");
  const notes = get("notes").slice(0, 500);
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 5);
  const gallery = form.getAll("gallery").map(String).filter((s) => CUSTOM_GALLERY.includes(s)).slice(0, 5);

  if (files.length + gallery.length === 0 && notes.length < 10) return { ok: false, error: "Add a photo or describe your idea" };
  if (!phone) return { ok: false, error: PK_MOBILE_ERROR };
  const budgetMax = Number(get("budgetMax")) || 0;
  const lb = parseInt(get("size"), 10) || 0;
  if (budgetMax && lb && budgetMax < baseCakePrice(lb)) return { ok: false, error: `A ${lb} lb cake starts at Rs ${baseCakePrice(lb).toLocaleString("en-US")}. Please pick a higher budget or a smaller size.` };
  if (!date || date < earliestCustomDate(settings.customNoticeDays)) return { ok: false, error: `Please pick a date at least ${settings.customNoticeDays} days away` };
  const [day] = await getDays(date, date, settings);
  if (day.closed || !day.customAllowed) return { ok: false, error: "We can’t take custom cakes on that date. Please pick another." };

  let photos: string[];
  try {
    photos = [...gallery, ...(await Promise.all(files.map((f) => saveImage(f, "requests"))))];
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Upload failed" };
  }

  const db = await getDb();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCode("CR");
    try {
      await db.insert(schema.customRequests).values({
        code,
        phone,
        name: get("name").slice(0, 80),
        occasion: get("occasion").slice(0, 40) || "Other",
        notes,
        size: get("size").slice(0, 20),
        tiers: get("tiers").slice(0, 20),
        flavour: get("flavour").slice(0, 60),
        date,
        message: get("message").slice(0, 30),
        budget: get("budget").slice(0, 30) || null,
        photos,
      });
      const req = { code, name: get("name").slice(0, 80), phone, occasion: get("occasion") || "Other", size: get("size"), tiers: get("tiers"), flavour: get("flavour"), date, budget: get("budget") || null, message: get("message"), notes, photoCount: photos.length };
      after(() => alertBakery(settings, `New custom cake request #${code}`, requestAlertText(req, adminLink(`/admin/requests/${code}`))));
      return { ok: true, code };
    } catch (e) {
      if (!String(e).includes("unique")) throw e;
    }
  }
  return { ok: false, error: "Something went wrong, please try again" };
}

export type RequestSummary = { code: string; createdAt: string; status: RequestStatus; date: string; size: string; occasion: string; photo?: string; total?: number };

export async function getRequestSummaries(codes: string[]): Promise<RequestSummary[]> {
  const clean = [...new Set((codes ?? []).map(normalizeCode))].filter((c) => /^CR-[A-Z0-9]{5}$/.test(c)).slice(0, 50);
  if (!clean.length) return [];
  const db = await getDb();
  const rows = await db.select().from(schema.customRequests).where(inArray(schema.customRequests.code, clean));
  return rows
    .sort((a, b) => +b.createdAt - +a.createdAt)
    .map((r) => ({ code: r.code, createdAt: r.createdAt.toISOString(), status: r.status, date: r.date, size: r.size, occasion: r.occasion, photo: r.photos[0], total: r.quote?.total }));
}

export async function respondToQuote(code: string, accept: boolean): Promise<{ ok: true } | Fail> {
  const c = normalizeCode(code);
  const db = await getDb();
  const [r] = await db.select().from(schema.customRequests).where(eq(schema.customRequests.code, c)).limit(1);
  if (!r || r.status !== "Quote sent" || !r.quote) return { ok: false, error: "This quote can’t be changed any more" };
  const expires = new Date(r.quote.sentAt).getTime() + r.quote.validHours * 3600_000;
  if (accept && Date.now() > expires) return { ok: false, error: "This quote has expired. Message us and we’ll refresh it." };
  await db
    .update(schema.customRequests)
    .set({ status: accept ? "Accepted" : "Declined" })
    .where(and(eq(schema.customRequests.code, c), eq(schema.customRequests.status, "Quote sent")));
  return { ok: true };
}
