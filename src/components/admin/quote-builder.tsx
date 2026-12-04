"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { sendQuote } from "@/app/admin/actions";
import { rs } from "@/lib/data";
import type { Quote, RequestStatus } from "@/db/schema";
import { inputCls } from "./ui";

type Line = { id: number; label: string; amount: string };

export function QuoteBuilder({
  code,
  status,
  initial,
  defaults,
}: {
  code: string;
  status: RequestStatus;
  initial: Quote | null;
  defaults: { advancePercent: number; delivery: number; size: string; flavour: string };
}) {
  const router = useRouter();
  const [lines, setLines] = useState<Line[]>(
    initial?.lines.map((l, i) => ({ id: i, label: l.label, amount: String(l.amount) })) ?? [
      { id: 0, label: `${defaults.size} custom cake · ${defaults.flavour}`, amount: "" },
      { id: 1, label: "Decoration", amount: "" },
    ],
  );
  const [delivery, setDelivery] = useState(String(initial?.delivery ?? defaults.delivery));
  const [advance, setAdvance] = useState(String(initial?.advancePercent ?? defaults.advancePercent));
  const [valid, setValid] = useState(String(initial?.validHours ?? 48));
  const [message, setMessage] = useState(initial?.message ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const locked = status === "Accepted" || status === "Cancelled";

  const total = lines.reduce((s, l) => s + (Number(l.amount) || 0), 0) + (Number(delivery) || 0);
  const adv = Math.round((total * (Number(advance) || 0)) / 100);

  const submit = () =>
    start(async () => {
      setMsg(null);
      const r = await sendQuote(code, {
        lines: lines.map((l) => ({ label: l.label, amount: Number(l.amount) || 0 })),
        delivery: Number(delivery) || 0,
        advancePercent: Number(advance) || 0,
        validHours: Number(valid) || 48,
        message,
      });
      setMsg(r.ok ? { ok: true, text: "Quote sent. Share the link on WhatsApp." } : { ok: false, text: r.error });
      router.refresh();
    });

  return (
    <section className="h-fit rounded-[20px] border border-forest-100 bg-forest-50 p-5 md:p-6 lg:sticky lg:top-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[17px] font-bold">{initial ? "Quote" : "Build a quote"}</h2>
        {initial && <span className="text-[13px] text-ink-2">Sent {new Date(initial.sentAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>}
      </div>
      <ul className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {lines.map((l) => (
            <motion.li key={l.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-2">
              <input
                value={l.label}
                disabled={locked}
                onChange={(e) => setLines((ls) => ls.map((x) => (x.id === l.id ? { ...x, label: e.target.value } : x)))}
                placeholder="Item"
                className={`${inputCls} min-w-0 flex-1`}
              />
              <span className="relative w-[120px] shrink-0">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-ink-3">Rs</span>
                <input
                  value={l.amount}
                  disabled={locked}
                  inputMode="numeric"
                  onChange={(e) => setLines((ls) => ls.map((x) => (x.id === l.id ? { ...x, amount: e.target.value.replace(/\D/g, "") } : x)))}
                  className={`${inputCls} pl-9 text-right font-semibold`}
                />
              </span>
              {!locked && (
                <button onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))} aria-label="Remove line" className="grid size-9 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-white">
                  <X className="size-4" />
                </button>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!locked && (
        <button onClick={() => setLines((ls) => [...ls, { id: Date.now(), label: "", amount: "" }])} className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-forest-800">
          <Plus className="size-4" /> Add line
        </button>
      )}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <label className="text-[13px] font-semibold">
          Delivery (Rs)
          <input value={delivery} disabled={locked} inputMode="numeric" onChange={(e) => setDelivery(e.target.value.replace(/\D/g, ""))} className={`${inputCls} mt-1`} />
        </label>
        <label className="text-[13px] font-semibold">
          Advance %
          <input value={advance} disabled={locked} inputMode="numeric" onChange={(e) => setAdvance(e.target.value.replace(/\D/g, ""))} className={`${inputCls} mt-1`} />
        </label>
        <label className="text-[13px] font-semibold">
          Valid (hours)
          <input value={valid} disabled={locked} inputMode="numeric" onChange={(e) => setValid(e.target.value.replace(/\D/g, ""))} className={`${inputCls} mt-1`} />
        </label>
      </div>
      <label className="mt-4 block text-[13px] font-semibold">
        Message to customer
        <textarea value={message} disabled={locked} onChange={(e) => setMessage(e.target.value)} rows={3} placeholder="e.g. We can do this in pastel pink with fresh roses…" className={`${inputCls} mt-1 h-auto resize-none py-2.5`} />
      </label>
      <div className="mt-4 rounded-2xl bg-white p-4 text-[15px]">
        <div className="flex justify-between text-[18px] font-bold">
          <span>Total</span>
          <span>{rs(total)}</span>
        </div>
        <div className="mt-1 flex justify-between text-ink-2">
          <span>Advance ({advance || 0}%)</span>
          <span>{rs(adv)}</span>
        </div>
      </div>
      {msg && <p className={`mt-3 text-[14px] font-medium ${msg.ok ? "text-success" : "text-berry-600"}`}>{msg.text}</p>}
      {!locked && (
        <motion.button whileTap={{ scale: 0.97 }} onClick={submit} disabled={pending} className="btn-shine mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-forest-800 font-semibold text-cream-50 disabled:opacity-60">
          {pending && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
          {initial ? "Update & resend quote" : `Send quote · ${rs(total)}`}
        </motion.button>
      )}
      {locked && <p className="mt-4 text-[14px] text-ink-2">This request is {status.toLowerCase()}, so the quote is locked.</p>}
    </section>
  );
}
