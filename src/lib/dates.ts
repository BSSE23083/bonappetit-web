/**
 * Date helpers that always use the bakery's timezone, so "today" and the
 * order cut-off are the same on the server (often UTC) and in the browser.
 * Set NEXT_PUBLIC_TIMEZONE in your environment (default Asia/Karachi).
 */
export const TIMEZONE = process.env.NEXT_PUBLIC_TIMEZONE || "Asia/Karachi";

function parts(d: Date) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => f.find((p) => p.type === t)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) % 24, minute: Number(get("minute")) };
}

/** Today's date (yyyy-mm-dd) in the bakery's timezone. */
export function todayISO(now = new Date()) {
  return parts(now).date;
}

export function addDays(iso: string, n: number) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** Earliest date a regular order can be delivered: tomorrow, or the day after if past the cut-off. */
export function earliestOrderDate(cutoff: string, now = new Date()) {
  const p = parts(now);
  const [ch, cm] = cutoff.split(":").map(Number);
  const past = p.hour > ch || (p.hour === ch && p.minute >= (cm || 0));
  return addDays(p.date, past ? 2 : 1);
}

export function earliestCustomDate(noticeDays: number, now = new Date()) {
  return addDays(todayISO(now), noticeDays);
}

export function prettyDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}

export function weekday(iso: string) {
  return prettyDate(iso, { weekday: "short" });
}

export function dayOfMonth(iso: string) {
  return Number(iso.slice(8, 10));
}

export function prettyDateTime(d: Date | string) {
  return new Date(d).toLocaleString("en-GB", { timeZone: TIMEZONE, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

/** Milliseconds since `d`. Call only at request time (after `connection()`). */
export function msSince(d: Date) {
  return Date.now() - d.getTime();
}
