"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";
import { closeRange, saveDay } from "@/app/admin/actions";
import type { DayInfo } from "@/lib/availability";
import type { ShopSettings, OrderLine, OrderStatus, RequestStatus } from "@/db/schema";
import { prettyDate } from "@/lib/dates";
import { Card, Pill, inputCls } from "./ui";
import { Toggle } from "./controls";

type Props = {
  month: string;
  today: string;
  settings: ShopSettings;
  days: DayInfo[];
  orders: { date: string; code: string; slot: string; status: OrderStatus; name: string; lines: OrderLine[] }[];
  requests: { date: string; code: string; status: RequestStatus }[];
};

const shiftMonth = (m: string, by: number) => {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + by, 1));
  return d.toISOString().slice(0, 7);
};

export function AvailabilityCalendar({ month, today, settings, days, orders, requests }: Props) {
  const [selected, setSelected] = useState(days.find((d) => d.date >= today)?.date ?? days[0].date);
  const day = days.find((d) => d.date === selected) ?? days[0];
  const [y, m] = month.split("-").map(Number);
  const firstWeekday = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Monday = 0
  const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-[24px] font-bold">{label}</h2>
          <div className="flex gap-2">
            <Link href={`/admin/availability?m=${shiftMonth(month, -1)}`} aria-label="Previous month" className="grid size-10 place-items-center rounded-full border border-line hover:border-line-strong"><ChevronLeft className="size-4" /></Link>
            <Link href={`/admin/availability?m=${shiftMonth(month, 1)}`} aria-label="Next month" className="grid size-10 place-items-center rounded-full border border-line hover:border-line-strong"><ChevronRight className="size-4" /></Link>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase tracking-wide text-ink-3 md:gap-2">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1.5 md:gap-2">
          {Array.from({ length: firstWeekday }).map((_, i) => <span key={`e${i}`} />)}
          {days.map((d) => {
            const past = d.date < today;
            const on = d.date === selected;
            const pct = d.limit ? Math.min(1, d.booked / d.limit) : 1;
            const customs = requests.filter((r) => r.date === d.date).length;
            return (
              <button
                key={d.date}
                onClick={() => setSelected(d.date)}
                className={clsx(
                  "flex min-h-[64px] flex-col rounded-xl border p-1.5 text-left transition-colors md:min-h-[88px] md:p-2.5",
                  on ? "border-forest-800 bg-forest-800 text-cream-50" : d.closed ? "border-berry-50 bg-berry-50" : d.full ? "border-warning-bg bg-warning-bg" : "border-line bg-cream-50 hover:border-line-strong",
                  past && !on && "opacity-50",
                )}
              >
                <span className={clsx("text-[14px] font-bold md:text-[16px]", d.closed && !on && "text-berry-600 line-through")}>{Number(d.date.slice(8))}</span>
                <span className="mt-auto hidden text-[11px] md:block">{d.closed ? "Closed" : `${d.booked}/${d.limit} cakes`}</span>
                {!d.closed && (
                  <span className={clsx("mt-1 block h-1 overflow-hidden rounded-full", on ? "bg-forest-600" : "bg-line")}>
                    <span className={clsx("block h-full rounded-full", on ? "bg-rose-300" : d.full ? "bg-warning" : "bg-forest-600")} style={{ width: `${pct * 100}%` }} />
                  </span>
                )}
                {customs > 0 && <span className={clsx("mt-1 hidden text-[10px] font-semibold md:block", on ? "text-rose-300" : "text-berry-600")}>{customs} custom</span>}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-[12px] text-ink-2">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded bg-forest-600" /> Bookings</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded bg-warning" /> Full</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded bg-berry-600" /> Closed</span>
        </div>
      </Card>

      <div className="flex flex-col gap-4">
        <DayPanel key={day.date} day={day} defaultLimit={settings.dailyCakeLimit} orders={orders.filter((o) => o.date === day.date)} requests={requests.filter((r) => r.date === day.date)} />
        <RangeCloser />
      </div>
    </div>
  );
}

function DayPanel({ day, defaultLimit, orders, requests }: { day: DayInfo; defaultLimit: number; orders: Props["orders"]; requests: Props["requests"] }) {
  const router = useRouter();
  const [closed, setClosed] = useState(day.closed);
  const [limit, setLimit] = useState(String(day.limit));
  const [custom, setCustom] = useState(day.customAllowed);
  const [note, setNote] = useState(day.note);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      const r = await saveDay(day.date, { closed, cakeLimit: limit === "" ? null : Number(limit), customAllowed: custom, note });
      setMsg(r.ok ? "Saved" : r.error);
      router.refresh();
    });
  return (
    <Card title={prettyDate(day.date, { weekday: "long", day: "numeric", month: "long" })}>
      <p className="-mt-2 mb-4 text-[14px] text-ink-2">{day.booked} of {day.limit} cakes booked{requests.length ? ` · ${requests.length} custom` : ""}</p>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex-1"><p className="font-semibold">Open for orders</p><p className="text-[12px] text-ink-2">Switch off to close this day</p></div>
          <Toggle on={!closed} onChange={(v) => setClosed(!v)} label="Open" />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1"><p className="font-semibold">Max cakes</p><p className="text-[12px] text-ink-2">Default is {defaultLimit}. Brownies don’t count.</p></div>
          <div className="w-20 shrink-0">
            <input value={limit} inputMode="numeric" onChange={(e) => setLimit(e.target.value.replace(/\D/g, ""))} aria-label="Max cakes" className={`${inputCls} text-center`} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1"><p className="font-semibold">Accept custom cakes</p></div>
          <Toggle on={custom} onChange={setCustom} label="Custom cakes" />
        </div>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for yourself (optional)" className={inputCls} />
        <div className="flex items-center justify-end gap-3">
          {msg && <span className="text-[13px] text-ink-2">{msg}</span>}
          <button onClick={save} disabled={pending} className="h-10 rounded-full bg-forest-800 px-5 text-[14px] font-semibold text-cream-50 disabled:opacity-60">{pending ? "Saving…" : "Save day"}</button>
        </div>
      </div>
      {(orders.length > 0 || requests.length > 0) && (
        <ul className="mt-5 divide-y divide-line border-t border-line">
          {orders.map((o) => (
            <li key={o.code}>
              <Link href={`/admin/orders/${o.code}`} className="flex items-center gap-2 py-2.5 text-[14px] hover:bg-cream-50">
                <span className="w-24 shrink-0 font-semibold">{o.slot}</span>
                <span className="min-w-0 flex-1 truncate">{o.code} · {o.lines.map((l) => l.name).join(", ")}</span>
                <Pill status={o.status} />
              </Link>
            </li>
          ))}
          {requests.map((r) => (
            <li key={r.code}>
              <Link href={`/admin/requests/${r.code}`} className="flex items-center gap-2 py-2.5 text-[14px] hover:bg-cream-50">
                <span className="w-24 shrink-0 font-semibold">Custom</span>
                <span className="min-w-0 flex-1 truncate">{r.code}</span>
                <Pill status={r.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function RangeCloser() {
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [note, setNote] = useState("Holiday");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <Card title="Close a date range">
      <div className="grid grid-cols-2 gap-2">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From" className={inputCls} />
        <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} aria-label="To" className={inputCls} />
      </div>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason" className={`${inputCls} mt-2`} />
      <div className="mt-3 flex items-center justify-end gap-3">
        {msg && <span className="text-[13px] text-ink-2">{msg}</span>}
        <button
          disabled={pending || !from || !to}
          onClick={() =>
            start(async () => {
              const r = await closeRange(from, to, note);
              setMsg(r.ok ? r.message ?? "Done" : r.error);
              router.refresh();
            })
          }
          className="h-10 rounded-full border-[1.5px] border-forest-800 px-5 text-[14px] font-semibold text-forest-800 disabled:opacity-50"
        >
          Close these days
        </button>
      </div>
    </Card>
  );
}
