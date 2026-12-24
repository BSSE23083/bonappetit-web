"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Calendar, Check, ChevronDown, Clock, Gift, Heart, Store, Users } from "lucide-react";
import clsx from "clsx";
import { ProductCard, ProductImage } from "@/components/product-card";
import { Reveal, SplitHeading, Stagger, StaggerItem } from "@/components/motion";
import { AnimatedText, Stepper, Switch } from "@/components/ui/controls";
import { HowToOrder, OrderButtons, OrderHint } from "@/components/order-buttons";
import { type Flavour, type Product, productHref, rs } from "@/lib/data";
import { earliestOrderDate, prettyDate } from "@/lib/dates";
import { cakeOrderText } from "@/lib/order-message";
import { useStore } from "@/lib/store";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Pre-fill a brownie box evenly across the first allowed flavours. */
function defaultMix(product: Product, flavours: Flavour[], pieces: number): Record<string, number> {
  if (!product.mixUpTo || !pieces || !flavours.length) return {};
  const fl = flavours.slice(0, product.mixUpTo);
  const per = Math.floor(pieces / fl.length);
  const out: Record<string, number> = {};
  fl.forEach((f, i) => (out[f.id] = per + (i === 0 ? pieces - per * fl.length : 0)));
  return out;
}

export function ProductView({ product, related }: { product: Product; related: Product[] }) {
  const { settings, flavoursFor } = useStore();
  const isBox = !!product.mixUpTo;
  const flavours = flavoursFor(product.flavourIds);
  const available = product.sizes.filter((s) => s.available !== false);
  const [img, setImg] = useState(0);
  const [sizeId, setSizeId] = useState((available[Math.min(1, available.length - 1)] ?? product.sizes[0]).id);
  const [flavourId, setFlavourId] = useState(flavours[0]?.id);
  const [message, setMessage] = useState("");
  const [qty, setQty] = useState(1);
  const [fav, setFav] = useState(false);
  const [gift, setGift] = useState(true);

  const size = product.sizes.find((s) => s.id === sizeId)!;
  const pieces = isBox ? parseInt(size.label) : 0;
  const [mix, setMix] = useState<Record<string, number>>(() => defaultMix(product, flavours, pieces));
  const pickSize = (id: string) => {
    setSizeId(id);
    const s = product.sizes.find((x) => x.id === id)!;
    if (isBox) setMix(defaultMix(product, flavours, parseInt(s.label)));
  };

  const flavour = flavours.find((f) => f.id === flavourId);
  const filled = Object.values(mix).reduce((a, b) => a + b, 0);
  const mixCount = Object.values(mix).filter((v) => v > 0).length;
  const unit = size.price + (isBox ? 0 : flavour?.surcharge ?? 0);
  const total = unit * qty;
  const canOrder = !isBox || filled === pieces;

  // Earliest pickup depends on today's date, so it's worked out in the browser after load.
  const [minDate, setMinDate] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMinDate(earliestOrderDate(settings.orderNoticeDays));
  }, [settings.orderNoticeDays]);
  const [date, setDate] = useState("");
  const [customer, setCustomer] = useState("");
  const [notes, setNotes] = useState("");
  const [tried, setTried] = useState(false);
  const dateError = !date ? "Pick a pickup date" : minDate && date < minDate ? `The earliest pickup is ${prettyDate(minDate)}` : "";

  const check = () => {
    setTried(true);
    if (!canOrder) return false;
    if (dateError) {
      document.getElementById("pickup-date")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    return true;
  };

  const orderText = () =>
    cakeOrderText({
      name: product.name,
      size: size.label,
      flavour: isBox
        ? Object.entries(mix)
            .filter(([, v]) => v > 0)
            .map(([id, v]) => `${flavours.find((f) => f.id === id)?.name} ×${v}`)
            .join(", ")
        : flavour
          ? `${flavour.name}${flavour.surcharge ? ` (+${rs(flavour.surcharge)})` : ""}`
          : undefined,
      message: message.trim() || (isBox && gift ? "Gift note please" : undefined),
      qty,
      total,
      date,
      customer: customer.trim() || undefined,
      notes: notes.trim() || undefined,
      link: typeof window !== "undefined" ? window.location.origin + productHref(product) : undefined,
    });

  // Classic first, then Seasonal, then Signature (+ surcharge).
  const flavourGroups = [
    { tag: "", title: "Classic", note: "" },
    { tag: "Seasonal", title: "Seasonal", note: "While in season" },
    { tag: "Signature", title: "Signature", note: flavours.find((f) => f.tag === "Signature" && f.surcharge) ? `+ ${rs(flavours.find((f) => f.tag === "Signature")!.surcharge)}` : "" },
  ]
    .map((g) => ({ ...g, items: flavours.filter((f) => (f.tag || "") === g.tag) }))
    .filter((g) => g.items.length);

  return (
    <>
      <section className="mx-auto max-w-[1200px] pb-4 md:px-6 md:pb-20 md:pt-6">
        <p className="hidden text-[13px] text-ink-2 md:block">
          <Link href="/" className="hover:underline">Home</Link> /{" "}
          <Link href={`/${product.category}`} className="capitalize hover:underline">{product.category}</Link> / {product.name}
        </p>

        <div className="grid gap-0 md:mt-6 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-10 lg:gap-16">
          {/* Gallery */}
          <div className="md:sticky md:top-28 md:self-start">
            <div className="relative aspect-square overflow-hidden bg-cream-200 md:aspect-[600/660] md:rounded-[32px]">
              <AnimatePresence initial={false}>
                <motion.div
                  key={img}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 1.08 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.7, ease: EASE }}
                >
                  <ProductImage image={product.images[img]} alt={product.name} sizes="(min-width: 768px) 600px, 100vw" priority />
                </motion.div>
              </AnimatePresence>
              {/* soft fade into the page on mobile, no hard cut */}
              <div className="pointer-events-none absolute inset-x-0 -bottom-px h-40 bg-gradient-to-b from-transparent via-cream-50/70 to-cream-50 md:hidden" />
              <motion.button
                whileTap={{ scale: 0.85 }}
                onClick={() => setFav((f) => !f)}
                aria-label="Save"
                className="absolute right-4 top-4 grid size-12 place-items-center rounded-full bg-white shadow"
              >
                <Heart className={clsx("size-5 transition-colors", fav ? "fill-berry-600 text-berry-600" : "text-ink")} />
              </motion.button>
            </div>
            {product.images.length > 1 && (
              <div className="hidden gap-4 pt-4 md:flex">
                {product.images.map((im, i) => (
                  <button
                    key={i}
                    onClick={() => setImg(i)}
                    className={clsx(
                      "relative aspect-square w-[22%] overflow-hidden rounded-[18px] transition-all",
                      i === img ? "ring-[3px] ring-forest-800 ring-offset-2 ring-offset-cream-50" : "opacity-75 hover:opacity-100",
                    )}
                    aria-label={`Photo ${i + 1}`}
                  >
                    <ProductImage image={im} alt="" sizes="140px" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="relative -mt-16 px-5 pb-36 md:mt-0 md:px-0 md:pb-16">
            <Reveal y={16}>
              <span className="sticker inline-flex rounded-full bg-rose-100 px-3.5 py-2 text-berry-600">
                {product.category === "cakes" ? "Cakes" : "Brownies"}
                {product.badge ? ` · ${product.badge}` : ""}
              </span>
            </Reveal>
            <SplitHeading as="h1" immediate text={product.name} className="display-lg mt-4 text-[36px] text-forest-900 md:text-[52px]" />
            <div className="mt-3 flex items-baseline gap-2.5">
              <AnimatedText value={rs(unit)} className="text-[30px] font-bold md:text-[36px]" />
              <span className="text-[15px] text-ink-2">
                for {size.label}
                {!isBox && flavour ? ` · ${flavour.name}` : ""}
              </span>
            </div>
            <Reveal delay={0.1} y={16}>
              <p className="mt-4 text-[16px] leading-relaxed text-ink-2 md:text-[17px]">{product.description}</p>
            </Reveal>

            <HowToOrder className="mt-6" />

            {/* Size */}
            <Block title={product.category === "cakes" ? "Choose your size" : "Box size"} sub={product.category === "cakes" ? "Priced by the pound." : undefined}>
              <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${Math.min(product.sizes.length, 4)}, minmax(0,1fr))` }}>
                {product.sizes.map((s) => {
                  const on = s.id === sizeId;
                  const off = s.available === false;
                  return (
                    <motion.button
                      key={s.id}
                      whileTap={off ? undefined : { scale: 0.95 }}
                      onClick={() => pickSize(s.id)}
                      disabled={off}
                      aria-pressed={on}
                      className={clsx(
                        "relative flex h-[68px] flex-col items-center justify-center rounded-[16px] border transition-colors disabled:opacity-40",
                        on ? "border-transparent" : "border-line bg-white hover:border-line-strong",
                      )}
                    >
                      {on && (
                        <motion.span
                          layoutId="size-active"
                          className="absolute inset-0 rounded-[16px] border-2 border-forest-800 bg-forest-50"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        />
                      )}
                      <span className="relative text-[16px] font-semibold">{s.label}</span>
                      <span className="relative text-[13px] text-ink-2">{off ? "Sold out" : rs(s.price)}</span>
                    </motion.button>
                  );
                })}
              </div>
              {size.serves && (
                <motion.p key={size.serves} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-forest-50 px-3.5 py-2.5 text-[14px] font-medium text-forest-800">
                  <Users className="size-4" /> {size.label} serves {size.serves}
                </motion.p>
              )}
            </Block>

            {/* Flavour */}
            {!isBox && flavours.length > 0 && (
              <Block title="Choose a flavour" sub="The design stays the same, the flavour is yours.">
                {flavourGroups.map((g) => (
                <div key={g.title} className="mt-4 first:mt-0">
                <p className="mb-2 flex items-baseline gap-2 text-[13px] font-bold uppercase tracking-wide text-forest-800">
                  {g.title}
                  {g.note && <span className="text-[12px] font-semibold normal-case tracking-normal text-berry-600">{g.note}</span>}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {g.items.map((f) => {
                    const on = f.id === flavourId;
                    return (
                      <motion.button
                        key={f.id}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setFlavourId(f.id)}
                        aria-pressed={on}
                        className={clsx(
                          "relative flex items-center gap-3 rounded-[16px] border px-4 py-3 text-left transition-colors",
                          on ? "border-transparent" : "border-line bg-white hover:border-line-strong",
                        )}
                      >
                        {on && (
                          <motion.span layoutId="flavour-active" className="absolute inset-0 rounded-[16px] border-2 border-forest-800 bg-forest-50" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
                        )}
                        <span className="relative size-7 shrink-0 rounded-full ring-1 ring-black/5" style={{ background: f.swatch }} />
                        <span className="relative flex-1">
                          <span className="block text-[15px] font-semibold">{f.name}</span>
                          <span className="block text-[13px] text-ink-2">
                            {f.note}
                            {f.surcharge ? <b className="font-semibold text-ink"> · + {rs(f.surcharge)}</b> : null}
                          </span>
                        </span>
                        <span className={clsx("relative grid size-[22px] place-items-center rounded-full border-2 transition-colors", on ? "border-forest-800 bg-forest-800" : "border-line-strong bg-white")}>
                          {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><Check className="size-3 text-cream-50" strokeWidth={3.5} /></motion.span>}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
                </div>
                ))}
              </Block>
            )}

            {/* Brownie box builder */}
            {isBox && (
              <Block title="Fill your box" sub={`Mix up to ${product.mixUpTo} flavours.`}>
                <div className="flex items-center justify-between">
                  <span className={clsx("sticker rounded-full px-3 py-1.5", filled === pieces ? "bg-success-bg text-success" : "bg-warning-bg text-warning")}>
                    {filled} of {pieces} added
                  </span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
                  <motion.div className="h-full rounded-full bg-forest-800" animate={{ width: `${(filled / pieces) * 100}%` }} transition={{ type: "spring", stiffness: 200, damping: 26 }} />
                </div>
                <ul className="mt-2 divide-y divide-line">
                  {flavours.map((f) => {
                    const v = mix[f.id] ?? 0;
                    const lockedNew = v === 0 && mixCount >= product.mixUpTo!;
                    return (
                      <li key={f.id} className="flex items-center gap-3 py-3">
                        <span className="size-6 shrink-0 rounded-full" style={{ background: f.swatch }} />
                        <span className="flex-1">
                          <span className="block text-[15px] font-semibold">{f.name}</span>
                          <span className="block text-[13px] text-ink-2">{f.note}</span>
                        </span>
                        <Stepper
                          size="sm"
                          label={`${f.name} pieces`}
                          min={0}
                          max={filled >= pieces || lockedNew ? v : pieces}
                          value={v}
                          onChange={(n) => setMix((m) => ({ ...m, [f.id]: n }))}
                        />
                      </li>
                    );
                  })}
                </ul>
              </Block>
            )}

            {/* Personalise */}
            {isBox && (
              <div className="mt-6 flex items-center gap-4 rounded-[16px] border border-line bg-white p-4">
                <Gift className="size-5 text-forest-800" />
                <div className="flex-1">
                  <p className="text-[15px] font-semibold">Add a gift note</p>
                  <p className="text-[13px] text-ink-2">Free · printed card inside the box</p>
                </div>
                <Switch checked={gift} onChange={setGift} label="Add a gift note" />
              </div>
            )}

            {product.messageOnCake && (
              <label className="mt-6 block">
                <span className="text-[14px] font-semibold">Message on cake (optional)</span>
                <input
                  value={message}
                  maxLength={30}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="e.g. Happy Birthday Sara"
                  className={fieldCls}
                />
                <span className="mt-1.5 block text-[13px] text-ink-2">{message.length}/30 characters</span>
              </label>
            )}

            {/* Your order */}
            <Block title="Pickup & your details" sub="Pickup only. Orders need at least a day, so the earliest pickup is tomorrow.">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block" id="pickup-date">
                  <span className="text-[14px] font-semibold">Pickup date</span>
                  <span className="relative mt-2 block">
                    <Calendar className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-forest-800" />
                    <input
                      type="date"
                      min={minDate || undefined}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      aria-invalid={tried && !!dateError}
                      className={clsx(fieldCls, "mt-0 pl-12", tried && dateError && "border-berry-600 focus:border-berry-600")}
                    />
                  </span>
                  <span className={clsx("mt-1.5 block text-[13px]", tried && dateError ? "font-medium text-berry-600" : "text-ink-2")}>
                    {tried && dateError ? dateError : minDate ? `Earliest: ${prettyDate(minDate)}` : "Earliest: tomorrow"}
                  </span>
                </label>
                <label className="block">
                  <span className="text-[14px] font-semibold">Your name (optional)</span>
                  <input value={customer} maxLength={60} autoComplete="name" onChange={(e) => setCustomer(e.target.value)} placeholder="So we know who’s ordering" className={fieldCls} />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[14px] font-semibold">Anything else? (optional)</span>
                  <input value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. pickup around 5 pm, candles please" className={fieldCls} />
                </label>
              </div>
            </Block>

            {/* Desktop order row */}
            <div className="mt-8 hidden md:block">
              <div className="mb-3 flex items-center justify-between gap-4 rounded-[16px] bg-cream-100 px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-[14px] font-semibold">Quantity</span>
                  <Stepper value={qty} onChange={setQty} />
                </div>
                <p className="text-right">
                  <span className="block text-[12px] text-ink-2">Total</span>
                  <AnimatedText value={rs(total)} className="text-[22px] font-bold" />
                </p>
              </div>
              <OrderHint className="mb-3 text-[15px] text-forest-900" />
              {canOrder ? <OrderButtons text={orderText} check={check} /> : <BoxNotFull />}
              <p className="mt-3 text-center text-[13px] text-ink-2">Opens WhatsApp with your order typed out. Just press send. We’ll confirm the price and pickup time.</p>
            </div>
            <div className="mt-5 hidden gap-6 rounded-[16px] bg-cream-100 p-4 md:flex">
              <Info icon={Store} a="Pickup only" b={settings.pickupAddress ? settings.pickupAddress : "Address shared on WhatsApp"} />
              <Info icon={Clock} a="Ready from tomorrow" b="Baked fresh to order" />
            </div>

            <Accordion
              items={[
                ["How ordering works", "Choose your size, flavour and pickup date, then tap Order on WhatsApp. Your order opens in WhatsApp already typed out, so just press send. On Instagram, the order is copied for you to paste in our DMs. We reply to confirm the price, pickup time and payment."],
                ["Ingredients & allergens", "Made with flour, butter, sugar, eggs, dairy and cocoa. Our kitchen also handles nuts."],
                ["Storage & care", "Keep refrigerated. Take out 20 minutes before serving. Best enjoyed within 2 days."],
                ["Pickup", "Pickup only, no delivery. Orders need at least a day, so the earliest pickup is tomorrow. Your cake is packed chilled in our signature green box."],
              ]}
            />
          </div>
        </div>
      </section>

      {/* Mobile sticky order bar */}
      <div className="fixed inset-x-0 bottom-[74px] z-30 border-t border-line bg-white px-5 py-3 shadow-[0_-8px_24px_rgb(42_28_23/0.08)] md:hidden">
        <OrderHint className="mb-2 text-[13px] text-forest-900" />
        <div className="flex items-center gap-4">
          <div className="shrink-0">
            <p className="text-[12px] text-ink-2">Total</p>
            <AnimatedText value={rs(total)} className="text-[20px] font-bold" />
          </div>
          {canOrder ? <OrderButtons text={orderText} check={check} compact /> : <BoxNotFull />}
        </div>
      </div>

      {related.length > 0 && (
        <section className="bg-cream-100 pb-6">
          <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-12 md:px-6 md:pt-16">
            <SplitHeading text="You may also like" className="display-lg text-[34px] text-forest-900 md:text-[48px]" />
            <Stagger className="no-scrollbar -mx-5 mt-8 flex snap-x gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
              {related.map((p) => (
                <StaggerItem key={p.slug} className="w-[64%] shrink-0 snap-start sm:w-[42%] md:w-auto">
                  <ProductCard product={p} />
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>
      )}
    </>
  );
}

function Block({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <Reveal y={20} className="mt-8">
      <h2 className="text-[18px] font-bold">{title}</h2>
      {sub && <p className="mt-0.5 text-[13px] text-ink-2">{sub}</p>}
      <div className="mt-3.5">{children}</div>
    </Reveal>
  );
}

function Info({ icon: Icon, a, b }: { icon: typeof Store; a: string; b: string }) {
  return (
    <div className="flex flex-1 items-center gap-3">
      <Icon className="size-5 text-forest-800" />
      <div>
        <p className="text-[15px] font-semibold">{a}</p>
        <p className="text-[13px] text-ink-2">{b}</p>
      </div>
    </div>
  );
}

const fieldCls =
  "mt-2 h-[52px] w-full rounded-xl border border-line-strong bg-white px-4 text-[15px] outline-none transition-shadow placeholder:text-ink-3 focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20";

function BoxNotFull() {
  return (
    <p className="flex h-[52px] w-full items-center justify-center rounded-full bg-cream-200 px-4 text-center text-[15px] font-semibold text-ink-2">
      Fill your box to order
    </p>
  );
}

function Accordion({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="mt-8 divide-y divide-line border-y border-line">
      {items.map(([t, body], i) => (
        <div key={t}>
          <button onClick={() => setOpen(open === i ? null : i)} className="flex h-14 w-full items-center justify-between text-left text-[15px] font-semibold" aria-expanded={open === i}>
            {t}
            <motion.span animate={{ rotate: open === i ? 180 : 0 }}>
              <ChevronDown className="size-5" />
            </motion.span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                <p className="pb-4 text-[15px] leading-relaxed text-ink-2">{body}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
