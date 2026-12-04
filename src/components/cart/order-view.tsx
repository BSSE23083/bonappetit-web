"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Banknote, Calendar, Check, Info, MapPin, MessageCircle, Phone, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons";
import clsx from "clsx";
import { ProductImage } from "@/components/product-card";
import { Reveal, SplitHeading } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { rs } from "@/lib/data";
import { prettyDate, prettyDateTime } from "@/lib/dates";
import { ORDER_STEPS } from "@/lib/orders";
import { useStore } from "@/lib/store";
import type { OrderLine, OrderStatus } from "@/db/schema";

const EASE = [0.22, 1, 0.36, 1] as const;

export type PublicOrder = {
  code: string;
  createdAt: string;
  firstName: string;
  method: "delivery" | "pickup";
  address: string | null;
  date: string;
  slot: string;
  payment: "cod" | "bank";
  paid: boolean;
  status: OrderStatus;
  lines: OrderLine[];
  subtotal: number;
  delivery: number;
  total: number;
  fresh: boolean;
  /** pre-filled WhatsApp message with the order details */
  waText: string;
};

export function OrderView({ order }: { order: PublicOrder }) {
  const { settings, wa } = useStore();
  const cancelled = order.status === "Cancelled";
  const stage = cancelled ? -1 : ORDER_STEPS.indexOf(order.status as (typeof ORDER_STEPS)[number]);
  const fresh = order.fresh && order.status === "Placed";
  const headline = cancelled
    ? "This order was cancelled"
    : ["Order placed", "Order confirmed", "Your cake is in the oven", "Ready for pickup", "Picked up. Enjoy!"][stage];

  return (
    <>
      <section className="relative overflow-hidden bg-forest-800 text-cream-50">
        {fresh && <Confetti />}
        <div className="relative mx-auto flex max-w-[1200px] flex-col items-start gap-6 px-5 pb-12 pt-10 md:flex-row md:items-end md:justify-between md:px-6 md:pb-14 md:pt-14">
          <div>
            {fresh && (
              <motion.div initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 15 }} className="mb-5 grid size-16 place-items-center rounded-full bg-rose-300">
                <svg viewBox="0 0 24 24" className="size-8 text-forest-900" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                  <motion.path d="M20 6 9 17l-5-5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3, duration: 0.45 }} />
                </svg>
              </motion.div>
            )}
            <p className="sticker text-rose-300">Order #{order.code}</p>
            <SplitHeading as="h1" immediate delay={0.1} text={fresh ? `Thank you, ${order.firstName}!` : headline} className="display-lg mt-2 text-[40px] md:text-[56px]" />
            <Reveal delay={0.3}>
              <p className="mt-3 text-[16px] text-forest-100 md:text-[18px]">
                {fresh
                  ? "We’ve sent your order to the bakery. Send it on WhatsApp too, to add extra details or ask us anything."
                  : cancelled
                    ? "Message us if you have any questions."
                    : `Pickup ${prettyDate(order.date)}, ${order.slot}`}
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.4} className="flex flex-wrap gap-2.5">
            {!cancelled && (
              <motion.a
                href={wa(order.waText)}
                target="_blank"
                rel="noopener"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="btn-shine inline-flex h-12 items-center gap-2 rounded-full bg-[#25D366] px-5 text-[15px] font-bold text-forest-900 shadow-[0_8px_24px_-10px_rgba(37,211,102,0.8)]"
              >
                <WhatsAppIcon className="size-[18px]" /> Send order on WhatsApp
              </motion.a>
            )}
            <a href={wa(`Hi! About my order #${order.code}`)} className="inline-flex h-12 items-center gap-2 rounded-full border-[1.5px] border-cream-100 px-5 text-[15px] font-semibold transition-colors hover:bg-cream-50 hover:text-forest-900">
              <MessageCircle className="size-[18px]" /> Ask a question
            </a>
            {settings.phone && (
              <a href={`tel:${settings.phone}`} className="inline-flex h-12 items-center gap-2 rounded-full border-[1.5px] border-cream-100 px-5 text-[15px] font-semibold transition-colors hover:bg-cream-50 hover:text-forest-900">
                <Phone className="size-[18px]" /> Call
              </a>
            )}
          </Reveal>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1200px] gap-6 px-5 pb-32 pt-8 md:grid-cols-[1fr_420px] md:gap-10 md:px-6 md:pb-24 md:pt-12">
        <Reveal>
          <div className="rounded-[28px] border border-line bg-white p-6 md:p-8">
            <h2 className="font-display text-[24px] font-bold">Order progress</h2>
            {cancelled ? (
              <p className="mt-5 flex items-center gap-3 rounded-2xl bg-berry-50 p-4 text-berry-600">
                <X className="size-5" /> Cancelled
              </p>
            ) : (
              <ol className="mt-6">
                {ORDER_STEPS.map((s, i) => {
                  const done = i < stage;
                  const now = i === stage;
                  const sub = [
                    `Placed ${prettyDateTime(order.createdAt)}`,
                    "The baker checks your order",
                    "Fresh out of our oven",
                    "Packed in our green box. Come by at your time slot",
                    "",
                  ][i];
                  return (
                    <li key={s} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <motion.span
                          initial={{ scale: 0 }}
                          whileInView={{ scale: 1 }}
                          viewport={{ once: true }}
                          transition={{ delay: i * 0.1, type: "spring", stiffness: 380, damping: 18 }}
                          className={clsx("relative grid size-8 place-items-center rounded-full", done || now ? "bg-forest-800 text-cream-50" : "border-2 border-line-strong bg-white")}
                        >
                          {(done || now) && <Check className="size-4" strokeWidth={3} />}
                          {now && i < ORDER_STEPS.length - 1 && (
                            <motion.span className="absolute inset-0 rounded-full border-2 border-forest-800" animate={{ scale: [1, 1.7], opacity: [0.7, 0] }} transition={{ repeat: Infinity, duration: 1.6, ease: "easeOut" }} />
                          )}
                        </motion.span>
                        {i < ORDER_STEPS.length - 1 && (
                          <motion.span
                            initial={{ scaleY: 0 }}
                            whileInView={{ scaleY: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.1 + i * 0.1, duration: 0.5, ease: EASE }}
                            className={clsx("h-10 w-0.5 origin-top", done ? "bg-forest-800" : "bg-line")}
                          />
                        )}
                      </div>
                      <div className="pb-5 pt-1">
                        <p className={clsx("text-[16px] font-semibold", !(done || now) && "text-ink-3")}>{s}</p>
                        {sub && <p className="text-[13px] text-ink-2">{sub}</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </Reveal>

        <div className="flex flex-col gap-5">
          <Reveal delay={0.1}>
            <div className="rounded-[24px] border border-line bg-white p-6">
              <h3 className="text-[18px] font-bold">{order.method === "delivery" ? "Delivery" : "Pickup"}</h3>
              <ul className="mt-4 space-y-3 text-[15px]">
                <li className="flex gap-3"><Calendar className="size-5 shrink-0 text-forest-800" /> {prettyDate(order.date)} · {order.slot}</li>
                {order.address && <li className="flex gap-3"><MapPin className="size-5 shrink-0 text-forest-800" /> {order.address}</li>}
                {order.method === "pickup" && (
                  <li className="flex gap-3">
                    <MapPin className="size-5 shrink-0 text-forest-800" /> {settings.pickupAddress || "We’ll share the pickup address on WhatsApp"}
                  </li>
                )}
                <li className="flex gap-3">
                  <Banknote className="size-5 shrink-0 text-forest-800" /> {rs(order.total)} · {order.payment === "cod" ? (order.method === "delivery" ? "Cash on delivery" : "Cash at pickup") : "Bank transfer"}
                  {order.paid && <span className="sticker rounded-full bg-success-bg px-2 py-0.5 text-[10px] text-success">Paid</span>}
                </li>
              </ul>
            </div>
          </Reveal>
          {order.payment === "bank" && !order.paid && !cancelled && (
            <Reveal delay={0.15}>
              <div className="rounded-2xl bg-info-bg p-5 text-[14px] text-info">
                <p className="flex items-center gap-2 font-semibold"><Info className="size-4" /> Bank transfer</p>
                <p className="mt-2 whitespace-pre-line">{settings.bankDetails || "We’ll share our bank details on WhatsApp."}</p>
                <p className="mt-2">Please send the receipt on WhatsApp with your order code <b>#{order.code}</b>.</p>
              </div>
            </Reveal>
          )}
          <Reveal delay={0.2}>
            <div className="rounded-[24px] border border-line bg-white p-6">
              <h3 className="text-[18px] font-bold">{order.lines.reduce((s, l) => s + l.qty, 0)} items</h3>
              <ul className="mt-4 space-y-3">
                {order.lines.map((l, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-xl"><ProductImage image={l.image} alt="" sizes="56px" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">{l.name}{l.qty > 1 ? ` ×${l.qty}` : ""}</span>
                      <span className="block truncate text-[13px] text-ink-2">{[l.sizeLabel, l.flavour].filter(Boolean).join(" · ")}</span>
                      {l.message && <span className="block truncate text-[13px] text-berry-600">“{l.message}”</span>}
                    </span>
                    <span className="text-[14px] font-semibold">{rs(l.unitPrice * l.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="my-4 h-px bg-line" />
              <dl className="space-y-1.5 text-[14px]">
                <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd>{rs(order.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-2">{order.method === "delivery" ? "Delivery" : "Pickup"}</dt><dd>{order.delivery ? rs(order.delivery) : "Free"}</dd></div>
                <div className="flex justify-between text-[16px] font-bold"><dt>Total</dt><dd>{rs(order.total)}</dd></div>
              </dl>
            </div>
          </Reveal>
          <Reveal delay={0.3} className="flex flex-col gap-2">
            <Button href="/cakes" variant="secondary">Continue shopping</Button>
            <Link href="/account" className="py-2 text-center text-[14px] font-semibold text-forest-800 hover:underline">All my orders</Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function Confetti() {
  const colors = ["#D9A9A3", "#F6EAD3", "#FBF6EC", "#C98F88", "#DCE8E3"];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 28 }, (_, i) => {
        const size = 6 + (i % 4) * 3;
        return (
          <motion.span
            key={i}
            className="absolute top-0 block rounded-[2px]"
            style={{ left: `${(i * 37) % 100}%`, width: size, height: size * 0.6, background: colors[i % colors.length] }}
            initial={{ y: -20, rotate: 0, opacity: 1 }}
            animate={{ y: 420, rotate: 360 + i * 30, opacity: [1, 1, 0] }}
            transition={{ duration: 2.2 + (i % 5) * 0.25, delay: (i % 7) * 0.08, ease: "easeIn" }}
          />
        );
      })}
    </div>
  );
}
