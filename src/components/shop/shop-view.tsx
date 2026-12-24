"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronDown, X } from "lucide-react";
import clsx from "clsx";
import { ProductCard } from "@/components/product-card";
import { Reveal, SplitHeading } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { OCCASIONS, type Category, type Product } from "@/lib/data";

type Sort = "popular" | "low" | "high";

export function ShopView({ category, products }: { category: Category; products: Product[] }) {
  const [badge, setBadge] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [sort, setSort] = useState<Sort>("popular");
  const [occasion, setOccasion] = useState<string | null>(null);

  // Home-page occasion cards link to /cakes?occasion=wedding. Read it after mount so the
  // product grid itself can still be pre-rendered.
  useEffect(() => {
    const o = new URLSearchParams(window.location.search).get("occasion");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (o && OCCASIONS.some((x) => x.id === o)) setOccasion(o);
  }, []);

  const pickOccasion = (o: string | null) => {
    setOccasion(o);
    const url = new URL(window.location.href);
    if (o) url.searchParams.set("occasion", o);
    else url.searchParams.delete("occasion");
    window.history.replaceState(window.history.state, "", url);
  };

  const filters: { label: string; kind: "badge" | "price"; value: string | number }[] =
    category === "cakes"
      ? [
          { label: "Bestsellers", kind: "badge", value: "Bestseller" },
          { label: "New", kind: "badge", value: "New" },
        ]
      : [];

  const list = useMemo(() => {
    let l = products
      .filter((p) => (badge ? p.badge === badge : true))
      .filter((p) => (maxPrice ? p.sizes[0].price <= maxPrice : true))
      .filter((p) => (occasion ? p.occasions.includes(occasion) : true));
    if (sort === "low") l = [...l].sort((a, b) => a.sizes[0].price - b.sizes[0].price);
    if (sort === "high") l = [...l].sort((a, b) => b.sizes[0].price - a.sizes[0].price);
    return l;
  }, [products, badge, maxPrice, sort, occasion]);

  const active = badge || maxPrice || occasion;
  const occasionLabel = OCCASIONS.find((o) => o.id === occasion)?.label;
  const title = category === "cakes" ? "Cakes, by the pound" : "Brownies & boxes";
  const intro =
    category === "cakes"
      ? "Every cake is baked to order for pickup. Pick a design, choose a size in pounds, then your flavour."
      : "Fudgy walnut & cranberry brownies, baked to order and packed in our signature green box.";

  return (
    <>
      <section className="bg-cream-100">
        <div className="mx-auto max-w-[1200px] px-5 pb-8 pt-8 md:px-6 md:pb-12 md:pt-12">
          <Reveal y={10}>
            <p className="text-[13px] text-ink-2">
              <Link href="/" className="hover:underline">Home</Link> / <span className="capitalize">{category}</span>
            </p>
          </Reveal>
          <SplitHeading as="h1" immediate text={title} className="display-lg mt-3 text-[40px] text-forest-900 md:text-[60px]" />
          <Reveal delay={0.2}>
            <p className="mt-3 max-w-[620px] text-[16px] text-ink-2 md:text-[18px]">{intro}</p>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 pb-16 pt-6 md:px-6 md:pb-24 md:pt-10">
        {/* Category switch + filters */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
            {(["cakes", "brownies"] as const).map((c) => (
              <Link
                key={c}
                href={`/${c}`}
                className={clsx(
                  "relative inline-flex h-10 shrink-0 items-center rounded-full px-[18px] text-[14px] font-semibold capitalize transition-colors",
                  c === category ? "text-cream-50" : "border border-line bg-white text-ink hover:border-line-strong",
                )}
              >
                {c === category && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-forest-800" />}
                <span className="relative">{c}</span>
              </Link>
            ))}
            <Link href="/custom" className="inline-flex h-10 shrink-0 items-center rounded-full border border-line bg-white px-[18px] text-[14px] font-semibold hover:border-line-strong">
              Custom
            </Link>
            {filters.length > 0 && <span className="mx-1 hidden w-px self-stretch bg-line md:block" />}
            {filters.map((f) => {
              const on = f.kind === "badge" ? badge === f.value : maxPrice === f.value;
              return (
                <motion.button
                  key={f.label}
                  whileTap={{ scale: 0.94 }}
                  onClick={() =>
                    f.kind === "badge"
                      ? setBadge(on ? null : (f.value as string))
                      : setMaxPrice(on ? null : (f.value as number))
                  }
                  className={clsx(
                    "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13px] font-semibold transition-colors",
                    on ? "border-forest-800 bg-forest-50 text-forest-800" : "border-line bg-white text-ink hover:border-line-strong",
                  )}
                >
                  {f.label}
                  <AnimatePresence>
                    {on && (
                      <motion.span initial={{ width: 0, opacity: 0 }} animate={{ width: "auto", opacity: 1 }} exit={{ width: 0, opacity: 0 }}>
                        <X className="size-3.5" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-[14px] text-ink-2 md:hidden">
              <motion.span key={list.length} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="inline-block font-semibold text-ink">
                {list.length}
              </motion.span>{" "}
              {category}
            </p>
            <label className="relative inline-flex h-11 items-center rounded-full border border-line bg-white pl-4 pr-10 text-[14px] font-semibold">
              <span className="sr-only">Sort</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="appearance-none bg-transparent pr-1 outline-none"
              >
                <option value="popular">Sort: Most popular</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 size-4" />
            </label>
          </div>
        </div>

        {category === "cakes" && (
          <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 md:mx-0 md:mt-5 md:flex-wrap md:px-0" role="group" aria-label="Occasion">
            {[{ id: null, short: "All occasions" }, ...OCCASIONS].map((o) => {
              const on = occasion === o.id;
              return (
                <motion.button
                  key={o.id ?? "all"}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => pickOccasion(o.id)}
                  aria-pressed={on}
                  className={clsx(
                    "inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-[13px] font-semibold transition-colors",
                    on ? "border-berry-600 bg-rose-100 text-berry-600" : "border-line bg-white text-ink hover:border-line-strong",
                  )}
                >
                  {o.short}
                </motion.button>
              );
            })}
          </div>
        )}

        <p className="mt-6 hidden text-[15px] text-ink-2 md:block">
          Showing <span className="font-semibold text-ink">{list.length}</span> {category}
          {occasionLabel ? <> for <span className="font-semibold text-ink">{occasionLabel}</span></> : active ? " · filtered" : ""}
        </p>

        <motion.div layout className="mt-5 grid grid-cols-2 gap-x-3.5 gap-y-8 md:mt-6 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:grid-cols-4">
          {/* The first list is simply there; only changes of filter are animated. */}
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((p, i) => (
              <motion.div
                key={p.slug}
                layout
                initial={{ opacity: 0, y: 30, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                transition={{ type: "spring", stiffness: 260, damping: 26, delay: Math.min(i, 8) * 0.04 }}
              >
                <ProductCard product={p} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {list.length === 0 && (
          <div className="mt-10 rounded-[24px] bg-white p-10 text-center">
            <p className="font-display text-[24px] font-bold">Nothing matches those filters</p>
            <p className="mt-2 text-ink-2">Try clearing a filter, or let us bake something just for you.</p>
            <div className="mt-6 flex justify-center gap-3">
              <Button variant="secondary" size="md" onClick={() => { setBadge(null); setMaxPrice(null); pickOccasion(null); }}>
                Clear filters
              </Button>
              <Button href="/custom" size="md">Custom cake</Button>
            </div>
          </div>
        )}

        <Reveal className="mt-16">
          <div className="flex flex-col items-start gap-5 rounded-[28px] bg-forest-800 p-7 md:flex-row md:items-center md:justify-between md:p-10">
            <div>
              <p className="sticker text-rose-300">Can’t find the one?</p>
              <p className="font-display mt-2 text-[26px] font-bold text-cream-50 md:text-[32px]">Send us your idea and we’ll bake it.</p>
            </div>
            <Button href="/custom" variant="cream" arrow>
              Start a custom order
            </Button>
          </div>
        </Reveal>
      </section>
    </>
  );
}

export function NotFoundLink() {
  return (
    <Link href="/cakes" className="inline-flex items-center gap-2 font-semibold text-forest-800">
      Back to cakes <ArrowRight className="size-4" />
    </Link>
  );
}
