"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { ArrowRight, Package, Search, Sparkles } from "lucide-react";
import clsx from "clsx";
import { ProductImage } from "@/components/product-card";
import { SplitHeading, Stagger, StaggerItem } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { rs } from "@/lib/data";
import { prettyDate } from "@/lib/dates";
import { ORDER_STEPS, useMine } from "@/lib/orders";
import { useHydrated } from "@/lib/client-store";
import { findOrder, getOrderSummaries, getRequestSummaries, type OrderSummary, type RequestSummary } from "@/app/actions/shop";

const TABS = [
  { id: "orders", label: "My orders", icon: Package },
  { id: "custom", label: "Custom requests", icon: Sparkles },
  { id: "track", label: "Track an order", icon: Search },
] as const;
type Tab = (typeof TABS)[number]["id"];

const statusTone: Record<string, string> = {
  Placed: "bg-info-bg text-info",
  Confirmed: "bg-info-bg text-info",
  Baking: "bg-warning-bg text-warning",
  Ready: "bg-success-bg text-success",
  "Out for delivery": "bg-info-bg text-info",
  Delivered: "bg-success-bg text-success",
  Cancelled: "bg-berry-50 text-berry-600",
  "Quote pending": "bg-warning-bg text-warning",
  "Quote sent": "bg-info-bg text-info",
  Accepted: "bg-success-bg text-success",
  Declined: "bg-berry-50 text-berry-600",
};

export function AccountView() {
  const [tab, setTab] = useState<Tab>("orders");
  const mine = useMine();
  const hydrated = useHydrated();
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [requests, setRequests] = useState<RequestSummary[] | null>(null);
  const orderKey = mine.orders.join(",");
  const requestKey = mine.requests.join(",");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#track") {
      const t = setTimeout(() => setTab("track"), 0);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    let live = true;
    getOrderSummaries(orderKey ? orderKey.split(",") : []).then((r) => live && setOrders(r));
    return () => {
      live = false;
    };
  }, [hydrated, orderKey]);

  useEffect(() => {
    if (!hydrated) return;
    let live = true;
    getRequestSummaries(requestKey ? requestKey.split(",") : []).then((r) => live && setRequests(r));
    return () => {
      live = false;
    };
  }, [hydrated, requestKey]);

  return (
    <section className="mx-auto max-w-[1200px] px-5 pb-32 pt-8 md:px-6 md:pb-24 md:pt-12">
      <SplitHeading as="h1" immediate text="My account" className="display-lg text-[42px] text-forest-900 md:text-[56px]" />
      <p className="mt-2 max-w-[560px] text-[15px] text-ink-2">Orders and requests placed on this device appear here. On another phone? Use “Track an order” with your order code.</p>
      <div className="mt-8 grid gap-8 md:grid-cols-[280px_1fr] md:gap-10">
        <nav className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-col md:gap-1 md:self-start md:rounded-[24px] md:border md:border-line md:bg-white md:p-3">
          {TABS.map((t) => {
            const on = t.id === tab;
            const Icon = t.icon;
            return (
              <button key={t.id} onClick={() => setTab(t.id)} className={clsx("relative flex h-11 shrink-0 items-center gap-3 rounded-full px-4 text-[15px] font-semibold md:h-12 md:rounded-xl", on ? "text-forest-800" : "text-ink")}>
                {on && <motion.span layoutId="acc-tab" className="absolute inset-0 rounded-full bg-forest-50 md:rounded-xl" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <Icon className="relative size-5" />
                <span className="relative">{t.label}</span>
              </button>
            );
          })}
        </nav>

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}>
            {tab === "orders" &&
              (orders === null ? <Loading /> : orders.length ? <OrdersList orders={orders} /> : <Empty title="No orders yet" body="When you place an order it shows up here so you can track it." cta={["Browse cakes", "/cakes"]} />)}
            {tab === "custom" &&
              (requests === null ? <Loading /> : requests.length ? <RequestsList requests={requests} /> : <Empty title="No custom requests yet" body="Share a photo of your dream cake and we’ll send you a quote." cta={["Request a custom cake", "/custom"]} />)}
            {tab === "track" && <Track />}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

function OrdersList({ orders }: { orders: OrderSummary[] }) {
  return (
    <Stagger className="flex flex-col gap-4" gap={0.08}>
      {orders.map((o) => {
        const stage = ORDER_STEPS.indexOf(o.status as (typeof ORDER_STEPS)[number]);
        return (
          <StaggerItem key={o.code}>
            <Link href={`/order/${o.code}`} className="group block rounded-[24px] border border-line bg-white p-5 transition-shadow hover:shadow-[var(--shadow-card)] md:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-[22px] font-bold">Order #{o.code}</p>
                  <p className="text-[14px] text-ink-2">
                    {o.method === "delivery" ? "Delivery" : "Pickup"} {prettyDate(o.date)} · {o.slot} · {rs(o.total)}
                  </p>
                </div>
                <span className={clsx("sticker shrink-0 rounded-full px-3 py-1.5 text-[11px]", statusTone[o.status])}>{o.status}</span>
              </div>
              {o.status !== "Cancelled" && (
                <div className="mt-4 flex gap-1.5">
                  {ORDER_STEPS.map((s, i) => (
                    <span key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                      <motion.span className="block h-full bg-forest-800" initial={{ width: 0 }} whileInView={{ width: i <= stage ? "100%" : 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.5 }} />
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-4 flex items-center gap-2.5">
                {o.lines.slice(0, 3).map((l, i) => (
                  <span key={i} className="relative size-14 overflow-hidden rounded-xl">
                    <ProductImage image={l.image} alt="" sizes="56px" />
                  </span>
                ))}
                {o.lines.length > 3 && <span className="grid size-14 place-items-center rounded-xl bg-cream-100 text-[14px] font-semibold text-ink-2">+{o.lines.length - 3}</span>}
                <span className="ml-auto inline-flex items-center gap-1.5 text-[14px] font-semibold text-forest-800">
                  Track order <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </StaggerItem>
        );
      })}
    </Stagger>
  );
}

function RequestsList({ requests }: { requests: RequestSummary[] }) {
  return (
    <Stagger className="flex flex-col gap-4" gap={0.08}>
      {requests.map((r) => (
        <StaggerItem key={r.code}>
          <Link href={`/request/${r.code}`} className="group flex items-center gap-4 rounded-[24px] border border-line bg-white p-5 transition-shadow hover:shadow-[var(--shadow-card)]">
            <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-cream-200">
              {r.photo && (r.photo.startsWith("/") ? <Image src={r.photo} alt="" fill sizes="64px" className="object-cover" /> : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.photo} alt="" className="size-full object-cover" />
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[20px] font-bold">Request #{r.code}</span>
              <span className="block text-[14px] text-ink-2">
                {r.occasion} · {r.size} · {prettyDate(r.date)}
                {r.total ? ` · ${rs(r.total)}` : ""}
              </span>
            </span>
            <span className={clsx("sticker shrink-0 rounded-full px-3 py-1.5 text-[11px]", statusTone[r.status])}>{r.status}</span>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  );
}

function Track() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [last4, setLast4] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await findOrder(code, last4);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.push(r.code.startsWith("BA") ? `/order/${r.code}` : `/request/${r.code}`);
  };
  return (
    <form onSubmit={submit} id="track" className="rounded-[28px] border border-line bg-white p-6 md:p-8">
      <h2 className="font-display text-[26px] font-bold">Track an order</h2>
      <p className="mt-1 text-[15px] text-ink-2">Enter the code from your confirmation (like BA-7K3Q9 or CR-4M2XP) and the last 4 digits of your phone.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_200px]">
        <label className="block">
          <span className="text-[14px] font-semibold">Order or request code</span>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="BA-XXXXX" className="mt-2 h-[52px] w-full rounded-xl border border-line-strong bg-white px-4 text-[15px] uppercase tracking-wider outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-3 focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20" />
        </label>
        <label className="block">
          <span className="text-[14px] font-semibold">Last 4 digits of phone</span>
          <input value={last4} inputMode="numeric" maxLength={4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))} placeholder="4567" className="mt-2 h-[52px] w-full rounded-xl border border-line-strong bg-white px-4 text-[15px] outline-none placeholder:text-ink-3 focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20" />
        </label>
      </div>
      {error && <p className="mt-3 text-[14px] font-medium text-berry-600">{error}</p>}
      <div className="mt-6">
        <Button type="submit" disabled={busy} arrow>
          {busy ? "Looking…" : "Find my order"}
        </Button>
      </div>
    </form>
  );
}

function Loading() {
  return (
    <div className="flex flex-col gap-4">
      {[0, 1].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-[24px] bg-cream-200" />
      ))}
    </div>
  );
}

function Empty({ title, body, cta }: { title: string; body: string; cta: [string, string] }) {
  return (
    <div className="rounded-[28px] border border-line bg-white px-6 py-14 text-center">
      <p className="font-display text-[26px] font-bold">{title}</p>
      <p className="mx-auto mt-2 max-w-[420px] text-[15px] text-ink-2">{body}</p>
      <div className="mt-6 flex justify-center">
        <Button href={cta[1]} arrow>
          {cta[0]}
        </Button>
      </div>
    </div>
  );
}
