"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { Calendar, Check, ImagePlus, Info, Upload, X } from "lucide-react";
import clsx from "clsx";
import { Reveal, SplitHeading, Stagger, StaggerItem } from "@/components/motion";
import { Button, Sticker } from "@/components/ui/button";
import { Chip } from "@/components/ui/controls";
import { CUSTOM_GALLERY, baseCakePrice, rs } from "@/lib/data";
import { PK_MOBILE_ERROR, parsePkMobile } from "@/lib/phone";
import { useStore } from "@/lib/store";
import { prettyDate as fmtDate } from "@/lib/dates";
import { rememberRequest } from "@/lib/orders";
import { submitCustomRequest } from "@/app/actions/shop";
import { shrinkImage } from "@/lib/image-resize";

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
type Photo = { id: string; url: string; name: string; file?: File };

export function CustomRequest({ earliest }: { earliest: string }) {
  const { settings: SETTINGS, flavours: allFlavours } = useStore();
  const FLAVOURS = [
    ...allFlavours.filter((f) => f.kind === "cake" && f.active !== false).map((f) => ({ id: f.id, name: f.name, note: f.note, swatch: f.swatch })),
    { id: "unsure", name: "Not sure yet", note: "The baker will suggest one", swatch: "#EADBBE" },
  ];
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [occasion, setOccasion] = useState("Birthday");
  const [notes, setNotes] = useState("");
  const [size, setSize] = useState("3");
  const [tiers, setTiers] = useState("1 tier");
  const [flavour, setFlavour] = useState(FLAVOURS[0]?.id ?? "unsure");
  const [date, setDate] = useState("");
  const minDate = earliest;
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [budget, setBudget] = useState<string | null>(null);
  const [phoneBlurred, setPhoneBlurred] = useState(false);
  const minBudget = baseCakePrice(parseInt(size, 10) || 1);
  const budgetOk = (b: (typeof BUDGETS)[number]) => b.max >= minBudget;
  const pickSize = (id: string) => {
    setSize(id);
    const lb = parseInt(id, 10) || 1;
    const chosen = BUDGETS.find((b) => b.label === budget);
    if (chosen && chosen.max < baseCakePrice(lb)) setBudget(null);
  };
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [drag, setDrag] = useState(false);
  const [serverError, setServerError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, 5 - photos.length);
    const next = await Promise.all(
      picked.map(async (f) => {
        const small = await shrinkImage(f);
        return { id: `${f.name}-${f.size}-${f.lastModified}`, url: URL.createObjectURL(small), name: f.name, file: small };
      }),
    );
    setPhotos((p) => [...p, ...next].slice(0, 5));
  };
  const pickGallery = (src: string) => {
    if (photos.length >= 5 || photos.some((p) => p.url === src)) return;
    setPhotos((p) => [...p, { id: src, url: src, name: "From our gallery" }]);
  };

  const errors = {
    photos: photos.length === 0 && notes.trim().length < 10 ? "Add a photo or describe your idea" : "",
    date: !date ? "Pick a date" : date < minDate ? `Pick a date from ${fmtDate(minDate)}` : "",
    phone: parsePkMobile(phone) ? "" : PK_MOBILE_ERROR,
  };
  const valid = !errors.photos && !errors.date && !errors.phone;

  const submit = async () => {
    setTouched(true);
    setServerError("");
    if (!valid) {
      document.querySelector("[data-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSending(true);
    const fd = new FormData();
    fd.set("name", name);
    fd.set("phone", parsePkMobile(phone) ?? phone);
    fd.set("occasion", occasion);
    fd.set("notes", notes);
    fd.set("size", SIZES.find((s) => s.id === size)?.label ?? size);
    fd.set("tiers", tiers);
    fd.set("flavour", FLAVOURS.find((f) => f.id === flavour)?.name ?? flavour);
    fd.set("date", date);
    fd.set("message", message);
    if (budget) {
      fd.set("budget", budget);
      const max = BUDGETS.find((b) => b.label === budget)?.max;
      if (max && Number.isFinite(max)) fd.set("budgetMax", String(max));
    }
    for (const p of photos) {
      if (p.file) fd.append("photos", p.file, p.file.name);
      else fd.append("gallery", p.url);
    }
    const res = await submitCustomRequest(fd);
    setSending(false);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    rememberRequest(res.code);
    setSent(res.code);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const flav = FLAVOURS.find((f) => f.id === flavour);
  const prettyDate = date ? fmtDate(date) : "Not chosen";

  if (sent) return <Sent id={sent} quoteHours={SETTINGS.quoteHours} advance={SETTINGS.advancePercent} />;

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
        <div className="flex flex-col gap-5">
          {/* 1 */}
          <Step n={1} title="Show us your idea" sub="Photos of cakes you love work best. Screenshots are fine." invalid={touched && !!errors.photos}>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                addFiles(e.dataTransfer.files);
              }}
              onClick={() => fileRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && fileRef.current?.click()}
              className={clsx(
                "flex cursor-pointer items-center gap-4 rounded-[20px] border-[1.5px] border-dashed p-5 transition-colors md:p-6",
                drag ? "border-forest-800 bg-forest-100" : "border-forest-600 bg-forest-50 hover:bg-forest-100",
              )}
            >
              <motion.span animate={drag ? { y: -6, scale: 1.1 } : { y: 0, scale: 1 }} className="grid size-14 shrink-0 place-items-center rounded-full bg-white">
                <Upload className="size-6 text-forest-800" />
              </motion.span>
              <span>
                <span className="block text-[16px] font-semibold text-forest-800">Drag photos here or tap to browse</span>
                <span className="block text-[13px] text-ink-2">JPG or PNG · up to 5 photos</span>
              </span>
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <AnimatePresence>
                {photos.map((p) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, scale: 0.6, rotate: -8 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ type: "spring", stiffness: 380, damping: 22 }}
                    className="relative size-[96px] overflow-hidden rounded-2xl md:size-[110px]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.name} className="size-full object-cover" />
                    <button
                      onClick={() => setPhotos((ps) => ps.filter((x) => x.id !== p.id))}
                      aria-label="Remove photo"
                      className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-ink/70 text-cream-50"
                    >
                      <X className="size-3.5" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {photos.length > 0 && photos.length < 5 && (
                <button onClick={() => fileRef.current?.click()} className="grid size-[96px] place-items-center rounded-2xl border-[1.5px] border-dashed border-line-strong text-ink-2 md:size-[110px]">
                  <span className="flex flex-col items-center gap-1 text-[12px] font-medium">
                    <ImagePlus className="size-5" /> {photos.length} of 5
                  </span>
                </button>
              )}
            </div>

            <p className="mt-5 text-[13px] font-semibold text-ink-2">Or pick one we’ve made before</p>
            <div className="no-scrollbar -mx-1 mt-2 flex gap-2.5 overflow-x-auto px-1 pb-1">
              {CUSTOM_GALLERY.map((src) => {
                const on = photos.some((p) => p.url === src);
                return (
                  <motion.button
                    key={src}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => pickGallery(src)}
                    className={clsx("relative size-[72px] shrink-0 overflow-hidden rounded-xl transition-all", on && "ring-[3px] ring-forest-800 ring-offset-2")}
                    aria-label="Use as reference"
                  >
                    <Image src={src} alt="" fill sizes="72px" className="object-cover" />
                    {on && (
                      <span className="absolute inset-0 grid place-items-center bg-forest-900/40">
                        <Check className="size-6 text-cream-50" strokeWidth={3} />
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>

            <p className="mt-6 text-[14px] font-semibold">Occasion</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {OCCASIONS.map((o) => (
                <Chip key={o} group="occasion" selected={occasion === o} onClick={() => setOccasion(o)}>
                  {o}
                </Chip>
              ))}
            </div>

            <label className="mt-6 block">
              <span className="text-[14px] font-semibold">Tell us more {photos.length ? "(optional)" : ""}</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, 500))}
                rows={4}
                placeholder="Like the first photo but in pastel pink, with fresh flowers. Name “Aleena” on top."
                className="mt-2 w-full resize-none rounded-xl border border-line-strong bg-white p-4 text-[15px] outline-none placeholder:text-ink-3 focus:border-forest-800 focus:ring-2 focus:ring-forest-800/20"
              />
              <span className="flex justify-between text-[13px]">
                <FieldError show={touched && !!errors.photos} text={errors.photos} />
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
          <Step n={3} title="Date & details" invalid={touched && (!!errors.date || !!errors.phone)}>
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
                <span className="text-[14px] font-semibold">Mobile number</span>
                <span
                  className={clsx(
                    "mt-2 flex h-[52px] overflow-hidden rounded-xl border bg-white focus-within:ring-2 focus-within:ring-forest-800/20",
                    (touched || phoneBlurred) && errors.phone ? "border-berry-600" : "border-line-strong focus-within:border-forest-800",
                  )}
                >
                  <span className="grid place-items-center bg-cream-100 px-3.5 text-[15px] font-semibold">+92</span>
                  <input
                    inputMode="tel"
                    value={phone}
                    autoComplete="tel-national"
                    maxLength={14}
                    aria-invalid={(touched || phoneBlurred) && !!errors.phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^\d\s+-]/g, ""))}
                    onBlur={() => phone && setPhoneBlurred(true)}
                    placeholder="300 1234567"
                    className="w-full bg-transparent px-3.5 text-[15px] outline-none placeholder:text-ink-3"
                  />
                </span>
                <FieldError show={(touched || phoneBlurred) && !!errors.phone} text={errors.phone} fallback="Our team will contact you on WhatsApp" />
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
                  ["Photos", photos.length ? `${photos.length} added` : "None yet"],
                  ["Occasion", occasion],
                  ["Size", `${SIZES.find((s) => s.id === size)?.label} · ${tiers}`],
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
                This is a request, not an order. Our team will contact you with a price, and you pay only after you accept it.
              </p>
              {serverError && (
                <p role="alert" className="mt-4 rounded-xl bg-berry-50 p-3 text-[14px] font-medium text-berry-600">
                  {serverError}
                </p>
              )}
              <div className="mt-5 hidden md:block">
                <SubmitButton sending={sending} onClick={submit} />
              </div>
              <p className="mt-3 hidden text-center text-[13px] text-forest-100 md:block">Our team will contact you within {SETTINGS.quoteHours} hours</p>
            </div>
          </Reveal>
        </aside>
      </section>

      <div className="fixed inset-x-0 bottom-[74px] z-30 border-t border-line bg-white/95 px-5 py-3 backdrop-blur md:hidden">
        {serverError && <p className="mb-2 text-center text-[13px] font-medium text-berry-600">{serverError}</p>}
        <SubmitButton sending={sending} onClick={submit} dark />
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
          <span className="grid size-9 place-items-center rounded-full bg-forest-800 text-[14px] font-bold text-cream-50">{n}</span>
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

function SubmitButton({ sending, onClick, dark }: { sending: boolean; onClick: () => void; dark?: boolean }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      disabled={sending}
      className={clsx(
        "btn-shine flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold",
        dark ? "bg-forest-800 text-cream-50" : "bg-cream-50 text-forest-900",
      )}
    >
      {sending ? (
        <>
          <motion.span className="size-[18px] rounded-full border-2 border-current border-t-transparent" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.7, ease: "linear" }} />
          Sending…
        </>
      ) : (
        "Send request"
      )}
    </motion.button>
  );
}

function Sent({ id, quoteHours, advance }: { id: string; quoteHours: number; advance: number }) {
  const steps = [
    ["Request sent", "Just now", true],
    ["Our team contacts you", `Within ${quoteHours} hours, with a price`, false],
    [`Pay ${advance}% advance`, "Books your date", false],
    ["Baked & ready for pickup", "On your chosen date", false],
  ] as const;
  return (
    <section className="mx-auto flex max-w-[560px] flex-col items-center px-5 pb-40 pt-14 text-center md:pb-24">
      <motion.div
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 16 }}
        className="grid size-24 place-items-center rounded-full bg-forest-800"
      >
        <svg viewBox="0 0 24 24" className="size-12 text-cream-50" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
          <motion.path d="M20 6 9 17l-5-5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.5 }} />
        </svg>
      </motion.div>
      <SplitHeading as="h1" immediate delay={0.3} text="Request sent!" className="display-lg mt-6 text-[44px] text-forest-900" />
      <Reveal delay={0.5}>
        <p className="mt-3 text-[16px] text-ink-2">Our team will contact you within {quoteHours} hours on WhatsApp. Your price will also show up here.</p>
        <p className="mt-4 inline-flex gap-2 rounded-full bg-cream-100 px-4 py-2 text-[14px]">
          Request <b>#{id}</b>
        </p>
      </Reveal>
      <Reveal delay={0.65} className="mt-8 w-full">
        <div className="rounded-[24px] border border-line bg-white p-6 text-left">
          <p className="text-[16px] font-bold">What happens next</p>
          <ol className="mt-4">
            {steps.map(([a, b, done], i) => (
              <li key={a} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.8 + i * 0.15, type: "spring", stiffness: 400, damping: 18 }}
                    className={clsx("grid size-6 place-items-center rounded-full", done ? "bg-forest-800 text-cream-50" : "border-2 border-line-strong bg-white")}
                  >
                    {done && <Check className="size-3.5" strokeWidth={3} />}
                  </motion.span>
                  {i < steps.length - 1 && (
                    <motion.span
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ delay: 0.9 + i * 0.15, duration: 0.4 }}
                      className={clsx("h-8 w-0.5 origin-top", done ? "bg-forest-800" : "bg-line")}
                    />
                  )}
                </div>
                <div className="pb-4">
                  <p className={clsx("text-[15px] font-semibold", !done && "text-ink-2")}>{a}</p>
                  <p className="text-[13px] text-ink-3">{b}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Reveal>
      <Reveal delay={0.8} className="mt-6 flex w-full flex-col gap-2">
        <Button href={`/request/${id}`} arrow>
          View my request
        </Button>
        <Button href="/" variant="ghost">
          Back to home
        </Button>
      </Reveal>
    </section>
  );
}
