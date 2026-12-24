"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Search, SlidersHorizontal, X } from "lucide-react";
import clsx from "clsx";
import { ProductCard } from "@/components/product-card";
import { Reveal, SplitHeading } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { OCCASIONS, type Category, type Product } from "@/lib/data";
import { useSaved } from "@/lib/saved";

const SORTS = [
  { id: "popular", label: "Most popular" },
  { id: "low", label: "Price: low to high" },
  { id: "high", label: "Price: high to low" },
] as const;
type Sort = (typeof SORTS)[number]["id"];

/** By starting price. */
const PRICES = [
  { id: "under-3", label: "Under Rs 3,000", min: 0, max: 2999 },
  { id: "3-5", label: "Rs 3,000 – 5,000", min: 3000, max: 5000 },
  { id: "over-5", label: "Over Rs 5,000", min: 5001, max: Infinity },
];
const SHOW = [
  { id: "Bestseller", label: "Bestsellers" },
  { id: "New", label: "New" },
  { id: "saved", label: "Saved" },
];

type Filters = { occasion: string | null; price: string | null; show: string | null; query: string };
const NONE: Filters = { occasion: null, price: null, show: null, query: "" };

const startPrice = (p: Product) => (p.sizes.find((s) => s.available !== false) ?? p.sizes[0]).price;

export function ShopView({ category, products }: { category: Category; products: Product[] }) {
  const [filters, setFilters] = useState<Filters>(NONE);
  const [sort, setSort] = useState<Sort>("popular");
  const [open, setOpen] = useState(false);
  const saved = useSaved();
  const cakes = category === "cakes";
  /** With only a few products there is nothing to search or filter. */
  const tools = products.length > 4;

  // Home-page occasion cards link to /cakes?occasion=wedding and the header's search icon to
  // /cakes#search. Both are read after mount so the grid itself can still be pre-rendered.
  useEffect(() => {
    const o = new URLSearchParams(window.location.search).get("occasion");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (o && OCCASIONS.some((x) => x.id === o)) setFilters((f) => ({ ...f, occasion: o }));
    if (window.location.hash === "#search") document.getElementById("shop-search")?.focus();
  }, []);

  const set = (change: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...change }));
    if ("occasion" in change) {
      const url = new URL(window.location.href);
      if (change.occasion) url.searchParams.set("occasion", change.occasion);
      else url.searchParams.delete("occasion");
      window.history.replaceState(window.history.state, "", url);
    }
  };

  const matches = useMemo(() => {
    const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
    const price = PRICES.find((x) => x.id === filters.price);
    return products
      .filter((p) => !filters.occasion || p.occasions.includes(filters.occasion))
      .filter((p) => !price || (startPrice(p) >= price.min && startPrice(p) <= price.max))
      .filter((p) => !filters.show || (filters.show === "saved" ? saved.includes(p.slug) : p.badge === filters.show))
      .filter((p) => {
        const text = `${p.name} ${p.short} ${p.occasions.map((o) => OCCASIONS.find((x) => x.id === o)?.label).join(" ")}`.toLowerCase();
        return words.every((w) => text.includes(w));
      });
  }, [products, filters, saved]);

  const list = useMemo(() => {
    if (sort === "popular") return matches;
    return [...matches].sort((a, b) => (startPrice(a) - startPrice(b)) * (sort === "low" ? 1 : -1));
  }, [matches, sort]);

  // A new selection fades in as one piece; moving 21 cards around one by one is too much for a phone.
  const grid = useRef<HTMLDivElement>(null);
  const shown = list.map((p) => p.slug).join();
  const before = useRef(shown);
  useEffect(() => {
    if (before.current === shown) return;
    before.current = shown;
    grid.current?.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
  }, [shown]);

  const active: { label: string; clear: () => void }[] = [];
  const occasion = OCCASIONS.find((o) => o.id === filters.occasion);
  const price = PRICES.find((p) => p.id === filters.price);
  const show = SHOW.find((s) => s.id === filters.show);
  if (occasion) active.push({ label: occasion.short, clear: () => set({ occasion: null }) });
  if (price) active.push({ label: price.label, clear: () => set({ price: null }) });
  if (show) active.push({ label: show.label, clear: () => set({ show: null }) });
  if (sort !== "popular") active.push({ label: SORTS.find((s) => s.id === sort)!.label, clear: () => setSort("popular") });
  const clearAll = () => {
    set(NONE);
    setSort("popular");
  };

  const noun = cakes ? (list.length === 1 ? "cake" : "cakes") : list.length === 1 ? "brownie box" : "brownie boxes";
  const title = cakes ? "Cakes, by the pound" : "Brownies & boxes";
  const intro = cakes
    ? "Every cake is baked to order for pickup. Pick a design, choose a size in pounds, then your flavour."
    : "Fudgy walnut & cranberry brownies, baked to order and packed in our signature green box.";

  return (
    <>
      <section className="bg-cream-100">
        <div className="mx-auto max-w-[1200px] px-5 pb-7 pt-7 md:px-6 md:pb-12 md:pt-12">
          <p className="text-[13px] text-ink-2">
            <Link href="/" className="hover:underline">Home</Link> / <span className="capitalize">{category}</span>
          </p>
          <SplitHeading as="h1" immediate text={title} className="display-lg mt-3 text-[36px] text-forest-900 md:text-[60px]" />
          <p className="mt-3 max-w-[620px] text-[15px] text-ink-2 md:text-[18px]">{intro}</p>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 pb-16 pt-5 md:px-6 md:pb-24 md:pt-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-6">
          <nav aria-label="Menu sections" className="grid grid-cols-3 rounded-full border border-line bg-white p-1 md:w-[340px]">
            {[
              ["Cakes", "/cakes"],
              ["Brownies", "/brownies"],
              ["Custom", "/custom"],
            ].map(([label, href]) => {
              const on = href === `/${category}`;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={clsx("grid h-10 place-items-center rounded-full text-[14px] font-semibold transition-colors", on ? "bg-forest-800 text-cream-50" : "text-ink hover:bg-cream-100")}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          {tools && (
            <div className="flex gap-2.5 md:flex-1 md:justify-end">
              <label className="relative min-w-0 flex-1 md:max-w-[320px]">
                <span className="sr-only">Search {category}</span>
                <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-ink-2" />
                <input
                  id="shop-search"
                  type="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={filters.query}
                  onChange={(e) => set({ query: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                  placeholder={`Search ${category}`}
                  className="h-12 w-full rounded-full border border-line bg-white pl-11 pr-11 text-[15px] outline-none placeholder:text-ink-2 focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20"
                />
                {filters.query && (
                  <button type="button" onClick={() => set({ query: "" })} aria-label="Clear search" className="absolute right-1 top-1 grid size-10 place-items-center rounded-full text-ink-2">
                    <X className="size-4" />
                  </button>
                )}
              </label>
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                aria-label={active.length ? `Filter and sort, ${active.length} on` : "Filter and sort"}
                className={clsx(
                  "relative flex size-12 shrink-0 items-center justify-center gap-2 rounded-full border text-[14px] font-semibold transition-colors md:w-auto md:px-5",
                  active.length ? "border-forest-800 bg-forest-50 text-forest-800" : "border-line bg-white text-ink hover:border-line-strong",
                )}
              >
                <SlidersHorizontal className="size-5 md:size-[18px]" />
                <span className="hidden md:inline">Filter & sort</span>
                {active.length > 0 && (
                  <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-berry-600 text-[12px] font-bold leading-none text-white">{active.length}</span>
                )}
              </button>
            </div>
          )}
        </div>

        {tools && cakes && (
          <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 md:mx-0 md:mt-5 md:flex-wrap md:px-0" role="group" aria-label="Occasion">
            {[{ id: null, short: "All" }, ...OCCASIONS].map((o) => (
              <Option key={o.id ?? "all"} on={filters.occasion === o.id} onClick={() => set({ occasion: o.id })}>
                {o.short}
              </Option>
            ))}
          </div>
        )}

        {tools && (
          <div className="mt-4 flex min-h-10 flex-wrap items-center gap-x-2 gap-y-2 md:mt-5">
            <p role="status" className="mr-1 text-[14px] text-ink-2">
              <b className="font-semibold text-ink">{list.length}</b> {noun}
            </p>
            {active.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={a.clear}
                aria-label={`Remove ${a.label}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-forest-50 pl-3.5 pr-3 text-[13px] font-semibold text-forest-800 hover:bg-forest-100"
              >
                {a.label} <X className="size-3.5" />
              </button>
            ))}
            {active.length > 1 && (
              <button type="button" onClick={clearAll} className="h-10 px-2 text-[13px] font-semibold text-ink-2 underline underline-offset-4">
                Clear all
              </button>
            )}
          </div>
        )}

        <div
          ref={grid}
          className={clsx(
            "mt-3 grid gap-x-3.5 gap-y-8 md:mt-5 md:gap-x-6 md:gap-y-12",
            products.length === 1 ? "mt-6 grid-cols-1 sm:max-w-[420px]" : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
          )}
        >
          {list.map((p, i) => (
            <ProductCard key={p.slug} product={p} eager={i < 4} sizes={products.length === 1 ? "420px" : "(min-width: 768px) 282px, 50vw"} />
          ))}
        </div>

        {list.length === 0 && (
          <div className="mt-4 rounded-[24px] border border-line bg-white px-6 py-10 text-center">
            <p className="font-display text-[24px] font-bold">{filters.show === "saved" && !saved.length ? "No saved cakes yet" : "No matches"}</p>
            <p className="mx-auto mt-2 max-w-[380px] text-[15px] text-ink-2">
              {filters.show === "saved" && !saved.length ? "Tap the heart on a cake to keep it here." : "Try fewer filters or another word, or let us bake something just for you."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button variant="secondary" size="md" onClick={clearAll}>
                Show all {category}
              </Button>
              <Button href="/custom" size="md">Custom cake</Button>
            </div>
          </div>
        )}

        <Reveal className="mt-16">
          <div className="flex flex-col items-start gap-5 rounded-[28px] bg-forest-800 p-7 md:flex-row md:items-center md:justify-between md:p-10">
            <div>
              <p className="sticker text-rose-300">Can’t find the one?</p>
              <p className="font-display mt-2 text-[26px] font-bold leading-tight text-cream-50 md:text-[32px]">Send us your idea and we’ll bake it.</p>
            </div>
            <Button href="/custom" variant="cream" arrow>
              Start a custom order
            </Button>
          </div>
        </Reveal>
      </section>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Filter & sort"
        footer={
          <>
            <Button variant="secondary" onClick={clearAll} disabled={!active.length} className="px-5!">
              Clear all
            </Button>
            <Button onClick={() => setOpen(false)} className="flex-1">
              Show {list.length} {noun}
            </Button>
          </>
        }
      >
        <fieldset>
          <legend className="text-[15px] font-bold text-ink">Sort by</legend>
          <div className="mt-1 divide-y divide-line">
            {SORTS.map((s) => (
              <label key={s.id} className="flex h-12 cursor-pointer items-center justify-between text-[15px] has-focus-visible:outline-2 has-focus-visible:outline-rose-400">
                <span className={clsx(sort === s.id && "font-semibold text-forest-800")}>{s.label}</span>
                <input type="radio" name="sort" value={s.id} checked={sort === s.id} onChange={() => setSort(s.id)} className="sr-only" />
                <span className={clsx("grid size-[22px] place-items-center rounded-full border-2", sort === s.id ? "border-forest-800 bg-forest-800" : "border-line-strong bg-white")}>
                  {sort === s.id && <Check className="size-3 text-cream-50" strokeWidth={3.5} />}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Group title="Show">
          {SHOW.map((s) => (
            <Option key={s.id} on={filters.show === s.id} onClick={() => set({ show: filters.show === s.id ? null : s.id })}>
              {s.label}
              {s.id === "saved" && saved.length ? ` (${products.filter((p) => saved.includes(p.slug)).length})` : ""}
            </Option>
          ))}
        </Group>
        <Group title="Starting price">
          {PRICES.map((p) => (
            <Option key={p.id} on={filters.price === p.id} onClick={() => set({ price: filters.price === p.id ? null : p.id })}>
              {p.label}
            </Option>
          ))}
        </Group>
        {cakes && (
          <Group title="Occasion">
            {OCCASIONS.map((o) => (
              <Option key={o.id} on={filters.occasion === o.id} onClick={() => set({ occasion: filters.occasion === o.id ? null : o.id })}>
                {o.short}
              </Option>
            ))}
          </Group>
        )}
      </Sheet>
    </>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={title} className="mt-6">
      <p className="text-[15px] font-bold text-ink">{title}</p>
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Option({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={clsx(
        "press inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-[14px] font-semibold",
        on ? "border-forest-800 bg-forest-50 text-forest-800" : "border-line bg-white text-ink hover:border-line-strong",
      )}
    >
      {children}
    </button>
  );
}
