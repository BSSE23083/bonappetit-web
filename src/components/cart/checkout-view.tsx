"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { AlertCircle, Banknote, ChevronLeft, Landmark, Lock, MapPin, Store, Truck } from "lucide-react";
import clsx from "clsx";
import { ProductImage } from "@/components/product-card";
import { Reveal, SplitHeading } from "@/components/motion";
import { AnimatedText } from "@/components/ui/controls";
import { useCart } from "@/lib/cart";
import { rs } from "@/lib/data";
import { useStore } from "@/lib/store";
import { deliveryFor } from "@/lib/pricing";
import { dayOfMonth, weekday } from "@/lib/dates";
import { rememberOrder } from "@/lib/orders";
import { getCheckoutDays, placeOrder } from "@/app/actions/shop";
import type { DayInfo } from "@/lib/availability";

export function CheckoutView() {
  const router = useRouter();
  const { settings } = useStore();
  const { lines, subtotal, ready, clear } = useCart();
  const [method, setMethod] = useState<"delivery" | "pickup">("delivery");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [days, setDays] = useState<DayInfo[] | null>(null);
  const [taking, setTaking] = useState(true);
  const [pickedDate, setDate] = useState("");
  const [slot, setSlot] = useState(settings.slots[Math.min(3, settings.slots.length - 1)] ?? "");
  const [payment, setPayment] = useState<"cod" | "bank">("cod");
  const [touched, setTouched] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    getCheckoutDays().then((r) => {
      if (!live) return;
      setDays(r.days);
      setTaking(r.takingOrders);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (ready && lines.length === 0 && !placing) router.replace("/cart");
  }, [ready, lines.length, placing, router]);

  const hasCakes = lines.some((l) => l.category === "cakes");
  const cakeQty = lines.filter((l) => l.category === "cakes").reduce((s, l) => s + l.qty, 0);
  const usable = (d: DayInfo) => !d.closed && !(hasCakes && d.booked + cakeQty > d.limit);
  const firstOpen = days?.find(usable)?.date ?? "";
  const date = pickedDate && days?.some((d) => d.date === pickedDate && usable(d)) ? pickedDate : firstOpen;

  const delivery = deliveryFor(subtotal, method, settings.deliveryFee, settings.freeDeliveryOver);
  const total = subtotal + delivery;
  const errors = {
    name: name.trim().length < 2,
    phone: phone.replace(/\D/g, "").length < 10,
    address: method === "delivery" && address.trim().length < 6,
    date: !date,
  };
  const valid = !errors.name && !errors.phone && !errors.address && !errors.date;

  const place = async () => {
    setTouched(true);
    setError("");
    if (!valid || !taking) return;
    setPlacing(true);
    const res = await placeOrder({
      name,
      phone: `92${phone.replace(/\D/g, "").replace(/^0/, "")}`,
      method,
      address,
      date,
      slot,
      payment,
      notes,
      lines: lines.map((l) => ({ slug: l.slug, sizeId: l.sizeId, flavourId: l.flavourId, mix: l.mix, eggless: l.eggless, message: l.message, qty: l.qty })),
    });
    if (!res.ok) {
      setPlacing(false);
      setError(res.error);
      // capacity may have changed; refresh the calendar
      getCheckoutDays().then((r) => setDays(r.days));
      return;
    }
    rememberOrder(res.code);
    router.push(`/order/${res.code}`);
    // Empty the cart only after we've left checkout, so the page never flashes blank.
    setTimeout(clear, 600);
  };

  if (!ready || lines.length === 0) return <div className="min-h-[70vh]" />;

  return (
    <section className="mx-auto max-w-[1200px] px-5 pb-40 pt-6 md:px-6 md:pb-24 md:pt-10">
      <Link href="/cart" className="inline-flex items-center gap-1 text-[14px] font-semibold text-forest-800 hover:underline">
        <ChevronLeft className="size-4" /> Back to cart
      </Link>
      <SplitHeading as="h1" immediate text="Checkout" className="display-lg mt-3 text-[42px] text-forest-900 md:text-[56px]" />

      {!taking && (
        <p className="mt-5 flex gap-2.5 rounded-2xl bg-warning-bg p-4 text-[15px] text-warning">
          <AlertCircle className="mt-0.5 size-5 shrink-0" /> We’re not taking new orders right now. Please check back soon or message us on WhatsApp.
        </p>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-[minmax(0,1fr)_400px] md:gap-10">
        <div className="flex min-w-0 flex-col gap-5">
          <Block n={1} title="Delivery or pickup">
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["delivery", Truck, "Delivery", subtotal >= settings.freeDeliveryOver ? "Free for this order" : `${rs(settings.deliveryFee)} · free over ${rs(settings.freeDeliveryOver)}`],
                  ["pickup", Store, "Pickup", "From our kitchen · free"],
                ] as const
              ).map(([id, Icon, t, s]) => (
                <Option key={id} group="method" selected={method === id} onClick={() => setMethod(id)}>
                  <Icon className="size-5 shrink-0 text-forest-800" />
                  <span className="flex-1">
                    <span className="block text-[15px] font-semibold">{t}</span>
                    <span className="block text-[12px] text-ink-2">{s}</span>
                  </span>
                </Option>
              ))}
            </div>
            <AnimatePresence initial={false}>
              {method === "delivery" ? (
                <motion.div key="d" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <Field label="Delivery address" error={touched && errors.address ? "Enter your full address" : ""} className="pt-4">
                    <span className="relative block">
                      <MapPin className="pointer-events-none absolute left-4 top-4 size-5 text-forest-800" />
                      <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House, street, area and a landmark" className={inputCls(touched && errors.address, "resize-none py-3.5 pl-12")} />
                    </span>
                  </Field>
                </motion.div>
              ) : (
                settings.pickupAddress && (
                  <motion.p key="p" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pt-4 text-[14px] text-ink-2">
                    Pickup from: <b className="text-ink">{settings.pickupAddress}</b>
                  </motion.p>
                )
              )}
            </AnimatePresence>
          </Block>

          <Block n={2} title={method === "delivery" ? "Delivery date & time" : "Pickup date & time"}>
            <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
              {!days &&
                Array.from({ length: 7 }).map((_, i) => <span key={i} className="h-[78px] w-[72px] shrink-0 animate-pulse rounded-2xl bg-cream-200" />)}
              {days?.map((d) => {
                const on = d.date === date;
                const off = !usable(d);
                return (
                  <motion.button
                    key={d.date}
                    whileTap={off ? undefined : { scale: 0.94 }}
                    disabled={off}
                    onClick={() => setDate(d.date)}
                    className={clsx("relative flex h-[78px] w-[72px] shrink-0 flex-col items-center justify-center rounded-2xl border", on ? "border-transparent text-cream-50" : "border-line bg-white", off && "opacity-40")}
                  >
                    {on && <motion.span layoutId="day" className="absolute inset-0 rounded-2xl bg-forest-800" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                    <span className={clsx("relative text-[12px] font-medium", on ? "text-cream-100" : "text-ink-2")}>{weekday(d.date)}</span>
                    <span className={clsx("relative text-[22px] font-bold", off && "line-through")}>{dayOfMonth(d.date)}</span>
                    {off && <span className="relative text-[10px] font-semibold">{d.closed ? "Closed" : "Full"}</span>}
                  </motion.button>
                );
              })}
            </div>
            {touched && errors.date && <p className="mt-2 text-[13px] font-medium text-berry-600">No dates are open right now. Please message us.</p>}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {settings.slots.map((s) => {
                const on = slot === s;
                return (
                  <motion.button
                    key={s}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSlot(s)}
                    className={clsx("relative h-12 rounded-full border text-[14px] font-semibold", on ? "border-transparent text-forest-800" : "border-line bg-white")}
                  >
                    {on && <motion.span layoutId="slot" className="absolute inset-0 rounded-full border-2 border-forest-800 bg-forest-50" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                    <span className="relative">{s}</span>
                  </motion.button>
                );
              })}
            </div>
          </Block>

          <Block n={3} title="Your details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" error={touched && errors.name ? "Enter your name" : ""}>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className={inputCls(touched && errors.name)} />
              </Field>
              <Field label="Phone" error={touched && errors.phone ? "Enter a valid phone number" : ""} hint="For delivery updates on WhatsApp">
                <span className={clsx("flex h-[52px] overflow-hidden rounded-xl border bg-white focus-within:ring-2 focus-within:ring-forest-800/20", touched && errors.phone ? "border-berry-600" : "border-line-strong focus-within:border-forest-800")}>
                  <span className="grid place-items-center bg-cream-100 px-3.5 font-semibold">+92</span>
                  <input inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="300 1234567" className="w-full bg-transparent px-3.5 text-[15px] outline-none placeholder:text-ink-3" />
                </span>
              </Field>
              <Field label="Note for the baker (optional)" className="sm:col-span-2">
                <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="e.g. Please call before arriving" className={inputCls(false)} />
              </Field>
            </div>
          </Block>

          <Block n={4} title="Payment">
            <div className="grid gap-3 sm:grid-cols-2">
              <Option group="pay" selected={payment === "cod"} onClick={() => setPayment("cod")}>
                <Banknote className="size-5 shrink-0 text-forest-800" />
                <span className="flex-1">
                  <span className="block text-[15px] font-semibold">{method === "delivery" ? "Cash on delivery" : "Pay at pickup"}</span>
                  <span className="block text-[12px] text-ink-2">Pay when you receive it</span>
                </span>
              </Option>
              <Option group="pay" selected={payment === "bank"} onClick={() => setPayment("bank")}>
                <Landmark className="size-5 shrink-0 text-forest-800" />
                <span className="flex-1">
                  <span className="block text-[15px] font-semibold">Bank transfer</span>
                  <span className="block text-[12px] text-ink-2">Details shown after ordering</span>
                </span>
              </Option>
            </div>
          </Block>
        </div>

        <aside className="md:sticky md:top-28 md:self-start">
          <Reveal>
            <div className="rounded-[28px] bg-forest-800 p-6 text-cream-50 md:p-7">
              <h2 className="font-display text-[24px] font-bold">Order summary</h2>
              <ul className="mt-4 space-y-3">
                {lines.map((l) => (
                  <li key={l.key} className="flex items-center gap-3">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-xl">
                      <ProductImage image={l.image} alt="" sizes="56px" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">
                        {l.name}
                        {l.qty > 1 ? ` ×${l.qty}` : ""}
                      </span>
                      <span className="block truncate text-[13px] text-forest-100">{[l.sizeLabel, l.flavour].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="text-[14px] font-semibold">{rs(l.unitPrice * l.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="my-5 h-px bg-forest-600" />
              <dl className="space-y-2 text-[15px]">
                <div className="flex justify-between"><dt className="text-forest-100">Subtotal</dt><dd className="font-semibold">{rs(subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-forest-100">{method === "delivery" ? "Delivery" : "Pickup"}</dt><dd className="font-semibold"><AnimatedText value={delivery ? rs(delivery) : "Free"} /></dd></div>
              </dl>
              <div className="my-5 h-px bg-forest-600" />
              <div className="flex items-baseline justify-between">
                <span className="text-[17px] font-bold">Total</span>
                <AnimatedText value={rs(total)} className="text-[26px] font-bold" />
              </div>
              <AnimatePresence>
                {error && (
                  <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="mt-4 rounded-xl bg-berry-50 p-3 text-[14px] font-medium text-berry-600">
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>
              <div className="mt-5 hidden md:block">
                <PlaceButton placing={placing} total={total} onClick={place} disabled={!taking} light />
              </div>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[13px] text-forest-100">
                <Lock className="size-3.5" /> Free cancellation up to 24 hours before
              </p>
            </div>
          </Reveal>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-5 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur md:hidden">
        {error && <p className="mb-2 text-center text-[13px] font-medium text-berry-600">{error}</p>}
        <PlaceButton placing={placing} total={total} onClick={place} disabled={!taking} />
      </div>
    </section>
  );
}

const inputCls = (err?: boolean, extra = "") =>
  clsx(
    "h-[52px] w-full rounded-xl border bg-white px-4 text-[15px] outline-none transition-shadow placeholder:text-ink-3 focus:ring-2 focus:ring-forest-800/20",
    err ? "border-berry-600" : "border-line-strong focus:border-forest-800",
    extra,
    extra.includes("py-") && "h-auto",
  );

function Block({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <Reveal y={24}>
      <div className="rounded-[24px] border border-line bg-white p-5 md:p-7">
        <div className="mb-5 flex items-center gap-3">
          <span className="grid size-8 place-items-center rounded-full bg-forest-800 text-[13px] font-bold text-cream-50">{n}</span>
          <h2 className="font-display text-[22px] font-bold">{title}</h2>
        </div>
        {children}
      </div>
    </Reveal>
  );
}

function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="text-[14px] font-semibold">{label}</span>
      <span className="mt-2 block">{children}</span>
      <AnimatePresence mode="wait" initial={false}>
        {error ? (
          <motion.span key="e" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 block text-[13px] font-medium text-berry-600">
            {error}
          </motion.span>
        ) : hint ? (
          <motion.span key="h" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-1.5 block text-[13px] text-ink-2">
            {hint}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </label>
  );
}

function Option({ group, selected, onClick, children }: { group: string; selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      aria-pressed={selected}
      className={clsx("relative flex items-center gap-3 rounded-2xl border p-4 text-left", selected ? "border-transparent" : "border-line bg-white hover:border-line-strong")}
    >
      {selected && <motion.span layoutId={`opt-${group}`} className="absolute inset-0 rounded-2xl border-2 border-forest-800 bg-forest-50" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
      <span className="relative flex w-full items-center gap-3">
        {children}
        <span className={clsx("grid size-[22px] shrink-0 place-items-center rounded-full border-2", selected ? "border-forest-800" : "border-line-strong")}>
          {selected && <motion.span layoutId={`dot-${group}`} className="size-2.5 rounded-full bg-forest-800" />}
        </span>
      </span>
    </motion.button>
  );
}

function PlaceButton({ placing, total, onClick, light, disabled }: { placing: boolean; total: number; onClick: () => void; light?: boolean; disabled?: boolean }) {
  return (
    <motion.button
      onClick={onClick}
      disabled={placing || disabled}
      whileHover={disabled ? undefined : { scale: 1.02 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      className={clsx(
        "btn-shine flex h-[54px] w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold disabled:opacity-60",
        light ? "bg-cream-50 text-forest-900" : "bg-forest-800 text-cream-50",
      )}
    >
      {placing ? (
        <>
          <motion.span className="size-[18px] rounded-full border-2 border-current border-t-transparent" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.7, ease: "linear" }} />
          Placing your order…
        </>
      ) : (
        <>Place order · {rs(total)}</>
      )}
    </motion.button>
  );
}
