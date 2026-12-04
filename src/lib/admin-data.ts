import { and, asc, desc, eq, gte, ilike, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { OrderStatus, RequestStatus } from "@/db/schema";
import { getDays } from "./availability";
import { addDays, todayISO } from "./dates";
import { getSettings, toFlavour, toProduct } from "./queries";

/* Uncached reads for the admin panel. Always call requireAdmin() first. */

export async function dashboard() {
  const db = await getDb();
  const settings = await getSettings();
  const today = todayISO();
  const weekAgo = addDays(today, -6);
  const [todayOrders, newCount, pendingReq, expiring, recent, revenue7] = await Promise.all([
    db.select().from(schema.orders).where(and(eq(schema.orders.date, today), ne(schema.orders.status, "Cancelled"))).orderBy(asc(schema.orders.slot)),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.orders).where(eq(schema.orders.status, "Placed")),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.customRequests).where(eq(schema.customRequests.status, "Quote pending")),
    db.select().from(schema.customRequests).where(eq(schema.customRequests.status, "Quote sent")),
    db.select().from(schema.orders).orderBy(desc(schema.orders.createdAt)).limit(6),
    db
      .select({ day: schema.orders.date, total: sql<number>`coalesce(sum(${schema.orders.total}),0)::int`, n: sql<number>`count(*)::int` })
      .from(schema.orders)
      .where(and(gte(schema.orders.date, weekAgo), lte(schema.orders.date, today), ne(schema.orders.status, "Cancelled")))
      .groupBy(schema.orders.date),
  ]);
  const [day] = await getDays(today, today, settings);
  const bankToVerify = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.orders)
    .where(and(eq(schema.orders.payment, "bank"), eq(schema.orders.paid, false), ne(schema.orders.status, "Cancelled")));
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekAgo, i);
    const r = revenue7.find((x) => x.day === d);
    return { day: d, total: r?.total ?? 0, n: r?.n ?? 0 };
  });
  const soonExpiring = expiring.filter((r) => r.quote && new Date(r.quote.sentAt).getTime() + r.quote.validHours * 3600_000 - Date.now() < 6 * 3600_000);
  return {
    settings,
    today,
    todayOrders,
    revenueToday: todayOrders.reduce((s, o) => s + o.total, 0),
    collectedToday: todayOrders.filter((o) => o.paid).reduce((s, o) => s + o.total, 0),
    newCount: newCount[0]?.n ?? 0,
    pendingRequests: pendingReq[0]?.n ?? 0,
    expiringQuotes: soonExpiring,
    bankToVerify: bankToVerify[0]?.n ?? 0,
    capacity: day,
    recent,
    week,
  };
}

export async function listOrders(opts: { status?: string; q?: string; scope?: string }) {
  const db = await getDb();
  const today = todayISO();
  const where: SQL[] = [];
  if (opts.status && opts.status !== "all") where.push(eq(schema.orders.status, opts.status as OrderStatus));
  if (opts.scope === "upcoming") where.push(gte(schema.orders.date, today));
  if (opts.scope === "today") where.push(eq(schema.orders.date, today));
  if (opts.q) {
    const q = `%${opts.q.trim()}%`;
    where.push(or(ilike(schema.orders.code, q), ilike(schema.orders.customerName, q), ilike(schema.orders.phone, q))!);
  }
  const rows = await db
    .select()
    .from(schema.orders)
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(schema.orders.date), asc(schema.orders.slot), desc(schema.orders.createdAt))
    .limit(200);
  const counts = await db.select({ status: schema.orders.status, n: sql<number>`count(*)::int` }).from(schema.orders).groupBy(schema.orders.status);
  return { rows, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Record<string, number> };
}

export async function getOrderAdmin(code: string) {
  const db = await getDb();
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.code, code)).limit(1);
  if (!o) return null;
  const previous = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.orders)
    .where(and(eq(schema.orders.phone, o.phone), ne(schema.orders.id, o.id)));
  return { order: o, previousOrders: previous[0]?.n ?? 0 };
}

export async function listRequests(status?: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(schema.customRequests)
    .where(status && status !== "all" ? eq(schema.customRequests.status, status as RequestStatus) : undefined)
    .orderBy(desc(schema.customRequests.createdAt))
    .limit(200);
  const counts = await db.select({ status: schema.customRequests.status, n: sql<number>`count(*)::int` }).from(schema.customRequests).groupBy(schema.customRequests.status);
  return { rows, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Record<string, number> };
}

export async function getRequestAdmin(code: string) {
  const db = await getDb();
  const [r] = await db.select().from(schema.customRequests).where(eq(schema.customRequests.code, code)).limit(1);
  return r ?? null;
}

export async function listProductsAdmin() {
  const db = await getDb();
  const rows = await db.select().from(schema.products).orderBy(asc(schema.products.category), asc(schema.products.sort), asc(schema.products.id));
  const sold = await db.select({ lines: schema.orders.lines }).from(schema.orders).where(and(ne(schema.orders.status, "Cancelled"), gte(schema.orders.date, addDays(todayISO(), -30))));
  const counts: Record<string, number> = {};
  for (const o of sold) for (const l of o.lines) counts[l.slug] = (counts[l.slug] ?? 0) + l.qty;
  return rows.map((r) => ({ ...toProduct(r), sort: r.sort, sold30: counts[r.slug] ?? 0 }));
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

export async function monthAvailability(month: string) {
  const settings = await getSettings();
  const first = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const days = await getDays(first, last, settings);
  const db = await getDb();
  const orders = await db
    .select({ date: schema.orders.date, code: schema.orders.code, slot: schema.orders.slot, status: schema.orders.status, name: schema.orders.customerName, lines: schema.orders.lines })
    .from(schema.orders)
    .where(and(gte(schema.orders.date, first), lte(schema.orders.date, last), ne(schema.orders.status, "Cancelled")));
  const requests = await db
    .select({ date: schema.customRequests.date, code: schema.customRequests.code, status: schema.customRequests.status })
    .from(schema.customRequests)
    .where(and(gte(schema.customRequests.date, first), lte(schema.customRequests.date, last), inArray(schema.customRequests.status, ["Quote sent", "Accepted"])));
  return { settings, days, orders, requests };
}
