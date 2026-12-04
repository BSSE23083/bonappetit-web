import { and, gte, lte, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { ShopSettings } from "@/db/schema";
import { addDays } from "./dates";

export type DayInfo = {
  date: string;
  closed: boolean;
  limit: number;
  booked: number;
  full: boolean;
  customAllowed: boolean;
  note: string;
};

/** Capacity for each day in [from, to], combining defaults, per-day overrides and existing bookings. */
export async function getDays(from: string, to: string, settings: ShopSettings): Promise<DayInfo[]> {
  const db = await getDb();
  const [overrides, booked] = await Promise.all([
    db.select().from(schema.availability).where(and(gte(schema.availability.date, from), lte(schema.availability.date, to))),
    db
      .select({ date: schema.orders.date, cakes: sql<number>`coalesce(sum(${schema.orders.cakeCount}), 0)::int` })
      .from(schema.orders)
      .where(and(gte(schema.orders.date, from), lte(schema.orders.date, to), ne(schema.orders.status, "Cancelled")))
      .groupBy(schema.orders.date),
  ]);
  const out: DayInfo[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const o = overrides.find((x) => x.date === d);
    const b = booked.find((x) => x.date === d)?.cakes ?? 0;
    const limit = o?.cakeLimit ?? settings.dailyCakeLimit;
    out.push({
      date: d,
      closed: !!o?.closed,
      limit,
      booked: b,
      full: b >= limit,
      customAllowed: o ? o.customAllowed : true,
      note: o?.note ?? "",
    });
  }
  return out;
}
