/**
 * Order messages the customer sends to the bakery on WhatsApp or Instagram.
 * Nothing is stored: the message itself is the order.
 */
import { rs } from "./data";
import { prettyDate } from "./dates";

export type CakeOrder = {
  name: string;
  size: string;
  flavour?: string;
  flavourNote?: string;
  message?: string;
  qty: number;
  total: number;
  date?: string;
  customer?: string;
  notes?: string;
  link?: string;
};

const line = (label: string, value?: string) => (value ? `• ${label}: ${value}\n` : "");

export function cakeOrderText(o: CakeOrder) {
  return (
    `Hi Bon Appétit! I'd like to order:\n\n` +
    `*${o.qty > 1 ? `${o.qty} × ` : ""}${o.name}*\n` +
    line("Size", o.size) +
    line("Flavour", o.flavour) +
    line("Message on cake", o.message ? `“${o.message}”` : undefined) +
    line("Price", `${rs(o.total)}${o.qty > 1 ? ` (${o.qty} × ${rs(o.total / o.qty)})` : ""}`) +
    `\n` +
    line("Pickup date", o.date ? prettyDate(o.date, { weekday: "long", day: "numeric", month: "long" }) : "please suggest") +
    line("Name", o.customer) +
    line("Notes", o.notes) +
    (o.link ? `\n${o.link}\n` : "") +
    `\nPlease confirm my order. Thank you!`
  );
}

export type CustomOrder = {
  occasion: string;
  idea?: string;
  inspiration: string[];
  size: string;
  tiers: string;
  flavour: string;
  date?: string;
  message?: string;
  budget?: string;
  customer?: string;
};

export function customOrderText(o: CustomOrder) {
  return (
    `Hi Bon Appétit! I'd like a *custom cake*.\n\n` +
    line("Occasion", o.occasion) +
    line("Size", `${o.size} · ${o.tiers}`) +
    line("Flavour", o.flavour) +
    line("Message on cake", o.message ? `“${o.message}”` : undefined) +
    line("Date needed", o.date ? prettyDate(o.date, { weekday: "long", day: "numeric", month: "long" }) : undefined) +
    line("Budget", o.budget) +
    line("Name", o.customer) +
    (o.idea ? `\nMy idea:\n${o.idea}\n` : "") +
    (o.inspiration.length ? `\nInspiration from your gallery:\n${o.inspiration.join("\n")}\n` : "") +
    `\nI'll send my reference photos here.`
  );
}

/** Instagram can open a DM with the bakery but can't pre-fill text, so the message is copied first. */
export function instagramDmHref(handle: string) {
  const h = handle.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/.*$/, "");
  return h ? `https://ig.me/m/${h}` : "";
}

export function instagramProfileHref(handle: string) {
  const h = handle.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/.*$/, "");
  return h ? `https://instagram.com/${h}` : "";
}
