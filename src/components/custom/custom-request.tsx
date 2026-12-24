"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Calendar, Check, Info } from "lucide-react";
import clsx from "clsx";
import { Reveal, SplitHeading, Stagger, StaggerItem } from "@/components/motion";
import { Sticker } from "@/components/ui/button";
import { Chip } from "@/components/ui/controls";
import { HowToOrder, OrderButtons, OrderHint } from "@/components/order-buttons";
import { CUSTOM_GALLERY, baseCakePrice, rs } from "@/lib/data";
import { useStore } from "@/lib/store";
import { earliestCustomDate, prettyDate as fmtDate } from "@/lib/dates";
import { customOrderText } from "@/lib/order-message";

const OCCASIONS = ["Birthday", "Wedding", "Anniversary", "Baby shower", "Graduation", "Other"];
const SIZES = [
  { id: "2", label: "2 lb", serves: "8–10 ppl" },
  { id: "3", label: "3 lb", serves: "12–15 ppl" },
  { id: "4", label: "4 lb", serves: "16–20 ppl" },
  { id: "5+", label: "5 lb +", serves: "20+ ppl" },
];
const TIERS = ["1 tier", "2 tiers", "3 tiers"];
/** max = the most this budget allows; a budget is disabled when it's below the starting price of the chosen size. */
const BUDGETS = [
  { label: "Under Rs 5k", max: 4999 },
  { label: "Rs 5k–8k", max: 8000 },
  { label: "Rs 8k–12k", max: 12000 },
  { label: "Rs 12k–20k", max: 20000 },
  { label: "Rs 20k +", max: Infinity },
];

export function CustomRequest() {
  const { settings: SETTINGS, flavours: allFlavours } = useStore();
  const FLAVOURS = [
    ...allFlavours.filter((f) => f.kind === "cake" && f.active !== false).map((f) => ({ id: f.id, name: f.name, note: f.note, swatch: f.swatch })),
    { id: "unsure", name: "Not sure yet", note: "The baker will suggest one", swatch: "#EADBBE" },
  ];
  const [picked, setPicked] = useState<string[]>([]);
  const [occasion, setOccasion] = useState("Birthday");
  const [notes, setNotes] = useState("");
  const [size, setSize] = useState("3");
  const [tiers, setTiers] = useState("1 tier");
  const [flavour, setFlavour] = useState(FLAVOURS[0]?.id ?? "unsure");
  const [date, setDate] = useState("");
  const [minDate, setMinDate] = useState("");
  useEffect(() => {
    // Depends on today's date, so it's worked out in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMinDate(earliestCustomDate(SETTINGS.customNoticeDays));
  }, [SETTINGS.customNoticeDays]);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [budget, setBudget] = useState<string | null>(null);
  const minBudget = baseCakePrice(parseInt(size, 10) || 1);
  const budgetOk = (b: (typeof BUDGETS)[number]) => b.max >= minBudget;
  const pickSize = (id: string) => {
    setSize(id);
    const lb = parseInt(id, 10) || 1;
    const chosen = BUDGETS.find((b) => b.label === budget);
    if (chosen && chosen.max < baseCakePrice(lb)) setBudget(null);
  };
  const [touched, setTouched] = useState(false);

  const togglePick = (src: string) =>
    setPicked((p) => (p.includes(src) ? p.filter((x) => x !== src) : p.length >= 3 ? p : [...p, src]));

  const errors = {
    idea: picked.length === 0 && notes.trim().length < 10 ? "Describe your idea or pick a cake below" : "",
    date: !date ? "Pick a date" : minDate && date < minDate ? `Pick a date from ${fmtDate(minDate)}` : "",
  };

  const check = () => {
    setTouched(true);
    if (errors.idea || errors.date) {
      document.querySelector("[data-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    return true;
  };

  const flav = FLAVOURS.find((f) => f.id === flavour);
  const sizeLabel = SIZES.find((s) => s.id === size)?.label ?? size;
  const text = () =>
    customOrderText({
      occasion,
      idea: notes.trim() || undefined,
      inspiration: picked.map((src) => window.location.origin + src),
      size: sizeLabel,
      tiers,
      flavour: flav?.name ?? "Not sure yet",
      date,
      message: message.trim() || undefined,
      budget: budget ?? undefined,
      customer: name.trim() || undefined,
    });
  const prettyDate = date ? fmtDate(date) : "Not chosen";

  return (
    <>
      {/* Header band */}
      <section className="bg-rose-300">
        <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-5 pb-12 pt-10 md:grid-cols-[1fr_auto] md:px-6 md:pb-14 md:pt-14">
          <div>
            <Reveal y={12}>
              <Sticker>Made just for you</Sticker>
            </Reveal>
            <SplitHeading as="h1" immediate text="Request a custom cake" className="display-lg mt-4 text-[42px] text-forest-900 md:text-[60px]" />
            <Reveal delay={0.2}>
              <p className="mt-4 max-w-[560px] text-[16px] text-forest-900 md:text-[18px]">
                Share your idea and our team will contact you within {SETTINGS.quoteHours} hours. Minimum {SETTINGS.customNoticeDays} days’ notice, from{" "}
                {SETTINGS.customMinLb} lb.
              </p>
            </Reveal>
          </div>
          <Stagger className="hidden gap-3 md:flex" gap={0.1}>
            {CUSTOM_GALLERY.slice(0, 3).map((src, i) => (
              <StaggerItem key={src} rotate={[-4, 2, 5][i]}>
                <div className="relative h-[190px] w-[150px] overflow-hidden rounded-[20px] border-[5px] border-cream-50 shadow-lg">
                  <Image src={src} alt="" fill sizes="150px" className="object-cover" />
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1200px] gap-6 px-5 pb-40 pt-8 md:grid-cols-[1fr_380px] md:gap-10 md:px-6 md:pb-24 md:pt-12">
        <div className="flex min-w-0 flex-col gap-5">
          <HowToOrder />
          {/* 1 */}
          <Step n={1} title="Show us your idea" sub="Describe it, or pick up to 3 cakes we’ve made before. You can send your own photos in the WhatsApp chat." invalid={touched && !!errors.idea}>
            <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
              {CUSTOM_GALLERY.map((src) => {
                const on = picked.includes(src);
                return (
                  <motion.button
                    key={src}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => togglePick(src)}
                    aria-pressed={on}
                    className={clsx("relative size-[88px] shrink-0 overflow-hidden rounded-xl transition-all md:size-[100px]", on && "ring-[3px] ring-forest-800 ring-offset-2")}
                    aria-label="Use as inspiration"
                  >
                    <Image src={src} alt="" fill sizes="100px" className="object-cover" />
                    {on && (
                      <span className="absolute inset-0 grid place-items-center bg-forest-900/40">
                        <Check className="size-6 text-cream-50" strokeWidth={3} />
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-forest-50 p-3 text-[13px] text-forest-800">
              <Info className="mt-0.5 size-4 shrink-0" />
              Have your own photos or screenshots? Send them in the WhatsApp chat right after your request opens.
            </p>

            <p className="mt-6 text-[14px] font-semibold">Occasion</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {OCCASIONS.map((o) => (
                <Chip key={o} group="occasion" selected={occasion === o} onClick={() => setOccasion(o)}>
                  {o}
                </Chip>
              ))}
            </div>

            <label className="mt-6 block">
              <span className="text-[14px] font-semibold">Describe your cake {picked.length ? "(optional)" : ""}</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, 500))}
                rows={4}
                placeholder="Like the first photo but in pastel pink, with fresh flowers. Name “Aleena” on top."
                className="mt-2 w-full resize-none rounded-xl border border-line-strong bg-white p-4 text-[15px] outline-none placeholder:text-ink-3 focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20"
              />
              <span className="flex justify-between text-[13px]">
                <FieldError show={touched && !!errors.idea} text={errors.idea} />
                <span className="ml-auto text-ink-3">{notes.length}/500</span>
              </span>
            </label>
          </Step>

          {/* 2 */}
          <Step n={2} title="Size, tiers & flavour" sub={`Custom designs start at ${SETTINGS.customMinLb} lb.`}>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SIZES.map((s) => {
                const on = s.id === size;
                return (
                  <motion.button
                    key={s.id}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => pickSize(s.id)}
                    className={clsx("relative flex h-[68px] flex-col items-center justify-center rounded-[16px] border", on ? "border-transparent" : "border-line bg-white hover:border-line-strong")}
                  >
                    {on && <motion.span layoutId="c-size" className="absolute inset-0 rounded-[16px] border-2 border-forest-800 bg-forest-50" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                    <span className="relative text-[16px] font-semibold">{s.label}</span>
                    <span className="relative text-[13px] text-ink-2">{s.serves}</span>
                  </motion.button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {TIERS.map((t) => (
                <Chip key={t} group="tiers" selected={tiers === t} onClick={() => setTiers(t)}>
                  {t}
                </Chip>
              ))}
            </div>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {FLAVOURS.map((f) => {
                const on = f.id === flavour;
                return (
                  <motion.button
                    key={f.id}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setFlavour(f.id)}
                    className={clsx("relative flex items-center gap-3 rounded-[16px] border px-4 py-3 text-left", on ? "border-transparent" : "border-line bg-white hover:border-line-strong")}
                  >
                    {on && <motion.span layoutId="c-flav" className="absolute inset-0 rounded-[16px] border-2 border-forest-800 bg-forest-50" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                    <span className="relative size-7 shrink-0 rounded-full ring-1 ring-black/5" style={{ background: f.swatch }} />
                    <span className="relative flex-1">
                      <span className="block text-[15px] font-semibold">{f.name}</span>
                      <span className="block text-[13px] text-ink-2">{f.note}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </Step>

          {/* 3 */}
          <Step n={3} title="Date & details" invalid={touched && !!errors.date}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-[14px] font-semibold">Date needed</span>
                <span className="relative mt-2 block">
                  <Calendar className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-forest-800" />
                  <input
                    type="date"
                    min={minDate}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={clsx(
                      "h-[52px] w-full rounded-xl border bg-white pl-12 pr-4 text-[15px] outline-none focus:ring-2 focus:ring-forest-800/20",
                      touched && errors.date ? "border-berry-600" : "border-line-strong focus:border-forest-800",
                    )}
                  />
                </span>
                <FieldError show={touched && !!errors.date} text={errors.date} fallback={`At least ${SETTINGS.customNoticeDays} days from today`} />
              </label>
              <label className="block">
                <span className="text-[14px] font-semibold">Message on cake</span>
                <input
                  value={message}
                  maxLength={30}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="e.g. Happy 5th Birthday Aleena"
                  className="mt-2 h-[52px] w-full rounded-xl border border-line-strong bg-white px-4 text-[15px] outline-none placeholder:text-ink-3 focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20"
                />
                <span className="mt-1.5 block text-[13px] text-ink-2">{message.length}/30 characters</span>
              </label>
              <label className="block">
                <span className="text-[14px] font-semibold">Your name (optional)</span>
                <input
                  value={name}
                  maxLength={80}
                  autoComplete="name"
                  onChange={(e) => setName(e.target.value)}
                  placeholder="So we know who to ask for"
                  className="mt-2 h-[52px] w-full rounded-xl border border-line-strong bg-white px-4 text-[15px] outline-none placeholder:text-ink-3 focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20"
                />
              </label>
              <div className="sm:col-span-2">
                <span className="text-[14px] font-semibold">Budget (optional)</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {BUDGETS.map((b) => {
                    const ok = budgetOk(b);
                    return (
                      <Chip key={b.label} group="budget" disabled={!ok} selected={budget === b.label} onClick={() => ok && setBudget(budget === b.label ? null : b.label)}>
                          {b.label}
                        </Chip>
                    );
                  })}
                </div>
                <p className="mt-2 text-[13px] text-ink-2">
                  A {SIZES.find((s) => s.id === size)?.label} cake starts at <b className="text-ink">{rs(minBudget)}</b>, so lower budgets are switched off.
                </p>
              </div>
            </div>
          </Step>
        </div>

        {/* Summary */}
        <aside className="md:sticky md:top-28 md:self-start">
          <Reveal>
            <div className="rounded-[28px] bg-forest-800 p-6 text-cream-50 md:p-7">
              <h2 className="font-display text-[24px] font-bold">Your request</h2>
              <dl className="mt-4 space-y-2.5 text-[15px]">
                {[
                  ["Inspiration", picked.length ? `${picked.length} picked` : "—"],
                  ["Occasion", occasion],
                  ["Size", `${sizeLabel} · ${tiers}`],
                  ["Flavour", flav?.name ?? "—"],
                  ["Date", prettyDate],
                  ["Message", message || "—"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <dt className="text-forest-100">{k}</dt>
                    <dd className="text-right font-semibold">
                      <motion.span key={v} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="inline-block">
                        {v}
                      </motion.span>
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="my-5 h-px bg-forest-600" />
              <p className="flex gap-2.5 rounded-2xl bg-forest-900 p-3.5 text-[13px] text-forest-100">
                <Info className="mt-0.5 size-4 shrink-0 text-rose-300" />
                Your request opens in WhatsApp, already typed out. Press send, add your photos, and our team will reply within {SETTINGS.quoteHours} hours with a price.
              </p>
              <div className="mt-5 hidden md:block">
                <OrderHint className="mb-3 text-[14px] text-cream-50" />
                <OrderButtons text={text} check={check} label="Send on WhatsApp" />
              </div>
            </div>
          </Reveal>
        </aside>
      </section>

      <div className="fixed inset-x-0 bottom-[74px] z-30 border-t border-line bg-white px-5 py-3 md:hidden">
        <OrderHint className="mb-2 text-[13px] text-forest-900" />
        <OrderButtons text={text} check={check} compact />
      </div>
    </>
  );
}

function Step({ n, title, sub, children, invalid }: { n: number; title: string; sub?: string; children: React.ReactNode; invalid?: boolean }) {
  return (
    <Reveal y={28}>
      <motion.div
        data-invalid={invalid ? "true" : "false"}
        animate={invalid ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.45 }}
        className={clsx("rounded-[24px] border bg-white p-5 md:p-7", invalid ? "border-berry-600" : "border-line")}
      >
        <div className="mb-5 flex items-center gap-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-forest-800 text-[14px] font-bold text-cream-50">{n}</span>
          <div>
            <h2 className="font-display text-[22px] font-bold md:text-[24px]">{title}</h2>
            {sub && <p className="text-[13px] text-ink-2">{sub}</p>}
          </div>
        </div>
        {children}
      </motion.div>
    </Reveal>
  );
}

function FieldError({ show, text, fallback }: { show: boolean; text: string; fallback?: string }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {show ? (
        <motion.span key="e" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 block text-[13px] font-medium text-berry-600">
          {text}
        </motion.span>
      ) : fallback ? (
        <motion.span key="f" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-1.5 block text-[13px] text-ink-2">
          {fallback}
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}
