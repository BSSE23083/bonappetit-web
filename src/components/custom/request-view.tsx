"use client";

import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useState, useTransition } from "react";
import { Check, Clock, MessageCircle, X } from "lucide-react";
import clsx from "clsx";
import { Reveal, SplitHeading } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { rs } from "@/lib/data";
import { prettyDate } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { respondToQuote } from "@/app/actions/shop";
import type { Quote, RequestStatus } from "@/db/schema";

export type PublicRequest = {
  code: string;
  status: RequestStatus;
  occasion: string;
  size: string;
  tiers: string;
  flavour: string;
  eggless: boolean;
  date: string;
  message: string;
  notes: string;
  photos: string[];
  quote: Quote | null;
  expiresAt: string | null;
  expired: boolean;
};

const tone: Record<RequestStatus, string> = {
  "Quote pending": "bg-warning-bg text-warning",
  "Quote sent": "bg-info-bg text-info",
  Accepted: "bg-success-bg text-success",
  Declined: "bg-berry-50 text-berry-600",
  Cancelled: "bg-berry-50 text-berry-600",
};

export function RequestView({ r }: { r: PublicRequest }) {
  const router = useRouter();
  const { settings, wa } = useStore();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  const respond = (accept: boolean) =>
    start(async () => {
      setError("");
      const res = await respondToQuote(r.code, accept);
      if (!res.ok) setError(res.error);
      router.refresh();
    });

  const advance = r.quote ? Math.round((r.quote.total * r.quote.advancePercent) / 100) : 0;
  const title =
    r.status === "Quote pending"
      ? "We’re preparing your quote"
      : r.status === "Quote sent"
        ? "Your quote is ready"
        : r.status === "Accepted"
          ? "Quote accepted. Your date is held!"
          : r.status === "Declined"
            ? "Quote declined"
            : "Request cancelled";

  return (
    <section className="mx-auto max-w-[1000px] px-5 pb-32 pt-8 md:px-6 md:pb-24 md:pt-12">
      <p className="sticker text-berry-600">Custom request #{r.code}</p>
      <SplitHeading as="h1" immediate text={title} className="display-lg mt-3 text-[38px] text-forest-900 md:text-[52px]" />
      <span className={clsx("sticker mt-4 inline-flex rounded-full px-3 py-1.5", tone[r.status])}>{r.status}</span>

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-5">
          {r.quote && (
            <Reveal>
              <div className="rounded-[28px] border border-line bg-white p-6 shadow-[var(--shadow-card)] md:p-8">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="sticker text-rose-400">Your quote</p>
                  {r.status === "Quote sent" && r.expiresAt && (
                    <p className={clsx("flex items-center gap-1.5 text-[13px]", r.expired ? "text-berry-600" : "text-ink-2")}>
                      <Clock className="size-4" /> {r.expired ? "Expired" : `Valid until ${new Date(r.expiresAt).toLocaleString("en-GB", { weekday: "short", hour: "numeric", minute: "2-digit" })}`}
                    </p>
                  )}
                </div>
                <p className="mt-1 text-[40px] font-bold leading-tight">{rs(r.quote.total)}</p>
                <ul className="mt-4 divide-y divide-line text-[15px]">
                  {r.quote.lines.map((l, i) => (
                    <li key={i} className="flex justify-between gap-4 py-2.5">
                      <span className="text-ink-2">{l.label}</span>
                      <span className="font-semibold">{rs(l.amount)}</span>
                    </li>
                  ))}
                  <li className="flex justify-between gap-4 py-2.5">
                    <span className="text-ink-2">Delivery</span>
                    <span className="font-semibold">{r.quote.delivery ? rs(r.quote.delivery) : "Free"}</span>
                  </li>
                </ul>
                <div className="mt-2 rounded-2xl bg-forest-50 p-4 text-[15px]">
                  <div className="flex justify-between font-semibold text-forest-800">
                    <span>Pay now ({r.quote.advancePercent}% advance)</span>
                    <span>{rs(advance)}</span>
                  </div>
                  <div className="mt-1 flex justify-between text-ink-2">
                    <span>Pay on delivery</span>
                    <span>{rs(r.quote.total - advance)}</span>
                  </div>
                </div>
                {r.quote.message && (
                  <div className="mt-5 rounded-2xl bg-cream-100 p-4">
                    <p className="text-[13px] font-semibold text-ink-2">From the baker</p>
                    <p className="mt-1 whitespace-pre-line text-[15px]">{r.quote.message}</p>
                  </div>
                )}
                {r.status === "Quote sent" && !r.expired && (
                  <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                    <Button onClick={() => respond(true)} disabled={pending} arrow className="flex-1">
                      Accept quote
                    </Button>
                    <Button onClick={() => respond(false)} disabled={pending} variant="secondary">
                      Decline
                    </Button>
                  </div>
                )}
                {error && <p className="mt-3 text-[14px] font-medium text-berry-600">{error}</p>}
                {r.status === "Accepted" && (
                  <div className="mt-6 rounded-2xl bg-info-bg p-4 text-[14px] text-info">
                    <p className="font-semibold">Next: pay the {rs(advance)} advance to book your date</p>
                    <p className="mt-1 whitespace-pre-line">{settings.bankDetails || "We’ll share payment details on WhatsApp."}</p>
                    <p className="mt-1">Send the receipt on WhatsApp with code <b>#{r.code}</b>.</p>
                  </div>
                )}
              </div>
            </Reveal>
          )}
          {!r.quote && (
            <Reveal>
              <div className="rounded-[28px] border border-line bg-white p-6 md:p-8">
                <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 2.5, repeatDelay: 1 }} className="grid size-14 place-items-center rounded-full bg-warning-bg">
                  <Clock className="size-7 text-warning" />
                </motion.div>
                <p className="mt-4 text-[17px] font-semibold">Quote coming within {settings.quoteHours} hours</p>
                <p className="mt-1 text-[15px] text-ink-2">We’ll message you on WhatsApp too. You can come back to this page any time.</p>
              </div>
            </Reveal>
          )}
          <a href={wa(`Hi! About my custom request #${r.code}`)} className="inline-flex items-center gap-2 self-start text-[15px] font-semibold text-forest-800 hover:underline">
            <MessageCircle className="size-[18px]" /> Ask a question on WhatsApp
          </a>
        </div>

        <Reveal delay={0.1}>
          <div className="rounded-[24px] border border-line bg-white p-6">
            <h2 className="text-[18px] font-bold">Your request</h2>
            {r.photos.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {r.photos.map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p} src={p} alt="Reference" className="size-20 rounded-xl object-cover" />
                ))}
              </div>
            )}
            <dl className="mt-4 space-y-2 text-[14px]">
              {[
                ["Occasion", r.occasion],
                ["Size", `${r.size} · ${r.tiers}`],
                ["Flavour", `${r.flavour}${r.eggless ? " · eggless" : ""}`],
                ["Date", prettyDate(r.date)],
                ["Message", r.message || "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-ink-2">{k}</dt>
                  <dd className="text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            {r.notes && <p className="mt-4 rounded-xl bg-cream-100 p-3 text-[14px] text-ink-2">“{r.notes}”</p>}
            {r.status === "Declined" && (
              <p className="mt-4 flex items-center gap-2 text-[14px] text-berry-600">
                <X className="size-4" /> You declined this quote.
              </p>
            )}
            {r.status === "Accepted" && (
              <p className="mt-4 flex items-center gap-2 text-[14px] text-success">
                <Check className="size-4" /> Accepted
              </p>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
