"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Lock, ShoppingBag, Trash2, Truck } from "lucide-react";
import { ProductImage } from "@/components/product-card";
import { Reveal, SplitHeading } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { AnimatedText, Stepper } from "@/components/ui/controls";
import { useCart } from "@/lib/cart";
import { rs } from "@/lib/data";
import { useStore } from "@/lib/store";

export function CartView() {
  const { lines, subtotal, delivery, total, setQty, remove, ready } = useCart();
  const { settings } = useStore();

  if (!ready) return <div className="min-h-[60vh]" />;

  if (lines.length === 0) {
    return (
      <section className="mx-auto flex min-h-[64vh] max-w-[480px] flex-col items-center justify-center px-6 pb-32 pt-10 text-center">
        <motion.div
          initial={{ scale: 0.4, rotate: -20, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 14 }}
          className="grid size-28 place-items-center rounded-full bg-rose-100"
        >
          <motion.span animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut" }}>
            <ShoppingBag className="size-12 text-berry-600" />
          </motion.span>
        </motion.div>
        <SplitHeading as="h1" immediate delay={0.15} text="Your cart is empty" className="display-lg mt-6 text-[38px] text-forest-900" />
        <Reveal delay={0.35}>
          <p className="mt-3 text-[16px] text-ink-2">Freshly baked treats are only a few taps away.</p>
        </Reveal>
        <Reveal delay={0.45} className="mt-7 flex w-full flex-col gap-3">
          <Button href="/cakes" arrow>
            Browse cakes
          </Button>
          <div className="flex justify-center gap-2">
            <Button href="/brownies" variant="secondary" size="md">
              Brownies
            </Button>
            <Button href="/custom" variant="secondary" size="md">
              Custom cake
            </Button>
          </div>
        </Reveal>
      </section>
    );
  }

  const toFree = Math.max(0, settings.freeDeliveryOver - subtotal);
  const pct = Math.min(1, subtotal / settings.freeDeliveryOver);

  return (
    <section className="mx-auto max-w-[1200px] px-5 pb-40 pt-8 md:px-6 md:pb-24 md:pt-12">
      <SplitHeading as="h1" immediate text="Your cart" className="display-lg text-[42px] text-forest-900 md:text-[56px]" />
      <p className="mt-2 text-[15px] text-ink-2">{lines.reduce((s, l) => s + l.qty, 0)} items · baked fresh for your chosen date</p>

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_400px] md:gap-10">
        <div className="flex flex-col gap-4">
          <div className="rounded-[18px] border border-forest-100 bg-forest-50 p-4">
            <p className="flex items-center gap-2.5 text-[15px] font-semibold text-forest-800">
              <Truck className="size-5" />
              {toFree > 0 ? <>Add {rs(toFree)} more for free delivery</> : <>You’ve unlocked free delivery!</>}
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-forest-100">
              <motion.div className="h-full rounded-full bg-forest-800" initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
            </div>
          </div>

          <AnimatePresence initial={false}>
            {lines.map((l) => (
              <motion.article
                key={l.key}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -80, height: 0, marginTop: -16, transition: { duration: 0.35 } }}
                className="flex gap-4 overflow-hidden rounded-[22px] border border-line bg-white p-4 md:gap-5 md:p-5"
              >
                <Link href={`/${l.category}/${l.slug}`} className="relative size-[88px] shrink-0 overflow-hidden rounded-2xl md:size-[120px]">
                  <ProductImage image={l.image} alt={l.name} sizes="120px" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-[18px] font-bold leading-tight md:text-[22px]">{l.name}</h2>
                    <motion.button whileTap={{ scale: 0.85 }} onClick={() => remove(l.key)} aria-label={`Remove ${l.name}`} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-cream-100 hover:text-berry-600">
                      <Trash2 className="size-[18px]" />
                    </motion.button>
                  </div>
                  <p className="mt-0.5 text-[14px] text-ink-2">
                    {[l.sizeLabel, l.flavour, l.eggless ? "Eggless" : ""].filter(Boolean).join(" · ")}
                  </p>
                  {l.message && <p className="mt-2 w-fit rounded-lg bg-rose-100 px-2.5 py-1 text-[13px] text-berry-600">“{l.message}”</p>}
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <Stepper size="sm" value={l.qty} onChange={(q) => setQty(l.key, q)} />
                    <AnimatedText value={rs(l.unitPrice * l.qty)} className="text-[16px] font-bold" />
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>

        <aside className="md:sticky md:top-28 md:self-start">
          <div className="rounded-[28px] border border-line bg-white p-6 shadow-[var(--shadow-card)] md:p-7">
            <h2 className="font-display text-[24px] font-bold">Order summary</h2>
            <dl className="mt-4 space-y-2.5 text-[15px]">
              <Row k="Subtotal" v={rs(subtotal)} />
              <Row k="Delivery" v={delivery ? rs(delivery) : "Free"} />
            </dl>
            <div className="my-4 h-px bg-line" />
            <div className="flex items-baseline justify-between">
              <span className="text-[17px] font-bold">Total</span>
              <AnimatedText value={rs(total)} className="text-[24px] font-bold" />
            </div>
            <div className="mt-5 hidden md:block">
              <Button href="/checkout" arrow className="w-full">
                Checkout
              </Button>
            </div>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[13px] text-ink-2">
              <Lock className="size-3.5" /> Pay on delivery or by bank transfer
            </p>
            <Link href="/cakes" className="mt-3 block text-center text-[14px] font-semibold text-forest-800 hover:underline">
              Continue shopping
            </Link>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-[74px] z-30 flex items-center gap-4 border-t border-line bg-white/95 px-5 py-3 backdrop-blur md:hidden">
        <div>
          <p className="text-[12px] text-ink-2">Total</p>
          <AnimatedText value={rs(total)} className="text-[20px] font-bold" />
        </div>
        <Button href="/checkout" arrow className="flex-1">
          Checkout
        </Button>
      </div>
    </section>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-ink-2">{k}</dt>
      <dd className="font-semibold">
        <AnimatedText value={v} />
      </dd>
    </div>
  );
}
