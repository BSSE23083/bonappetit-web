/**
 * Plain-text summaries of an order / custom request. Used for the WhatsApp
 * alert to the bakery, the email alert, and the "Send on WhatsApp" button the
 * customer sees after ordering. Safe for both server and browser.
 */
import type { OrderLine } from "@/db/schema";
import { rs } from "./data";
import { prettyDate } from "./dates";
import { prettyPkMobile } from "./phone";

export type OrderForMessage = {
  code: string;
  customerName: string;
  phone: string;
  date: string;
  slot: string;
  payment: "cod" | "bank";
  notes?: string;
  lines: OrderLine[];
  total: number;
};

export function orderLines(lines: OrderLine[]) {
  return lines
    .map((l) => {
      const opts = [l.sizeLabel, l.flavour].filter(Boolean).join(" · ");
      const msg = l.message ? `\n   Message on cake: “${l.message}”` : "";
      return `• ${l.qty > 1 ? `${l.qty} × ` : ""}${l.name} (${opts}) – ${rs(l.unitPrice * l.qty)}${msg}`;
    })
    .join("\n");
}

/** Message the bakery receives. */
export function orderAlertText(o: OrderForMessage, link?: string) {
  return [
    `🎂 New order #${o.code}`,
    orderLines(o.lines),
    `Pickup: ${prettyDate(o.date, { weekday: "short", day: "numeric", month: "short" })}, ${o.slot}`,
    `Total: ${rs(o.total)} · ${o.payment === "cod" ? "Cash at pickup" : "Bank transfer"}`,
    `Customer: ${o.customerName} · ${prettyPkMobile(o.phone)}`,
    o.notes ? `Notes: ${o.notes}` : "",
    link ? `Open: ${link}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Message the customer sends from the "Send order on WhatsApp" button. */
export function orderCustomerText(o: OrderForMessage) {
  return [
    `Hi Bon Appétit! I just placed order #${o.code}.`,
    orderLines(o.lines),
    `Pickup: ${prettyDate(o.date, { weekday: "short", day: "numeric", month: "short" })}, ${o.slot}`,
    `Total: ${rs(o.total)} · ${o.payment === "cod" ? "Cash at pickup" : "Bank transfer"}`,
    `Name: ${o.customerName}`,
    "",
    "Extra details / questions: ",
  ].join("\n");
}

export type RequestForMessage = {
  code: string;
  name: string;
  phone: string;
  occasion: string;
  size: string;
  tiers: string;
  flavour: string;
  date: string;
  budget?: string | null;
  message?: string;
  notes?: string;
  photoCount: number;
};

export function requestAlertText(r: RequestForMessage, link?: string) {
  return [
    `🎨 New custom cake request #${r.code}`,
    `${r.occasion} · ${r.size} · ${r.tiers} · ${r.flavour}`,
    `Date: ${prettyDate(r.date, { weekday: "short", day: "numeric", month: "short" })}`,
    r.budget ? `Budget: ${r.budget}` : "",
    r.message ? `Message on cake: “${r.message}”` : "",
    r.notes ? `Idea: ${r.notes}` : "",
    `${r.photoCount} reference photo${r.photoCount === 1 ? "" : "s"}`,
    `Customer: ${r.name || "—"} · ${prettyPkMobile(r.phone)}`,
    link ? `Open: ${link}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
