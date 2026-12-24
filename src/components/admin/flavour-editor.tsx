"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { saveFlavour } from "@/app/admin/actions";
import type { Flavour } from "@/lib/data";
import { Card, inputCls } from "./ui";
import { Toggle } from "./controls";

export function FlavourEditor({ title, kind, flavours }: { title: string; kind: "cake" | "brownie"; flavours: Flavour[] }) {
  const [adding, setAdding] = useState(false);
  return (
    <Card title={title} action={<button onClick={() => setAdding(true)} className="inline-flex h-11 items-center gap-1 px-2 text-[14px] font-semibold text-forest-800"><Plus className="size-4" /> Add</button>}>
      <ul className="flex flex-col gap-3">
        {adding && <Row kind={kind} onDone={() => setAdding(false)} />}
        {flavours.map((f, i) => (
          <Row key={f.id} kind={kind} flavour={f} sort={i + 1} />
        ))}
        {!flavours.length && !adding && <li className="py-6 text-center text-[14px] text-ink-2">No flavours yet. Tap Add to create one.</li>}
      </ul>
    </Card>
  );
}

function Row({ kind, flavour, sort, onDone }: { kind: "cake" | "brownie"; flavour?: Flavour; sort?: number; onDone?: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(flavour?.name ?? "");
  const [note, setNote] = useState(flavour?.note ?? "");
  const [surcharge, setSurcharge] = useState(String(flavour?.surcharge ?? 0));
  const [swatch, setSwatch] = useState(flavour?.swatch ?? "#EADBBE");
  const [tag, setTag] = useState(flavour?.tag ?? "");
  const [active, setActive] = useState(flavour?.active !== false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const dirty = !flavour || name !== flavour.name || note !== flavour.note || Number(surcharge) !== flavour.surcharge || swatch !== flavour.swatch || tag !== (flavour.tag ?? "") || active !== (flavour.active !== false);

  const save = (nextActive = active) =>
    start(async () => {
      const fd = new FormData();
      if (flavour) fd.set("id", flavour.id);
      fd.set("name", name);
      fd.set("note", note);
      fd.set("surcharge", surcharge);
      fd.set("swatch", swatch);
      fd.set("tag", tag);
      fd.set("kind", kind);
      fd.set("active", String(nextActive));
      fd.set("sort", String(sort ?? 99));
      const r = await saveFlavour(fd);
      setMsg(r.ok ? "Saved" : r.error);
      if (r.ok) {
        onDone?.();
        router.refresh();
      }
    });

  return (
    <li className={`rounded-2xl border p-3 ${active ? "border-line" : "border-dashed border-line-strong opacity-70"}`}>
      <div className="flex items-center gap-2">
        <input type="color" value={swatch} onChange={(e) => setSwatch(e.target.value)} aria-label="Colour" className="size-10 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0" />
        <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Flavour name" placeholder="Flavour name" className={`${inputCls} min-w-0 flex-1 font-semibold`} />
        <Toggle
          on={active}
          label="Offered"
          onChange={(v) => {
            setActive(v);
            if (flavour) save(v);
          }}
        />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <input value={note} onChange={(e) => setNote(e.target.value)} aria-label="Short note" placeholder="Short note, e.g. Most loved" className={`${inputCls} col-span-2`} />
        {kind === "cake" && (
          <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Group" className={inputCls}>
            <option value="">Classic</option>
            <option value="Seasonal">Seasonal</option>
            <option value="Signature">Signature</option>
          </select>
        )}
        <span className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-3">+Rs</span>
          <input value={surcharge} inputMode="numeric" onChange={(e) => setSurcharge(e.target.value.replace(/\D/g, ""))} aria-label="Extra charge" className={`${inputCls} pl-10 text-right`} />
        </span>
      </div>
      {(dirty || msg) && (
        <div className="mt-2 flex items-center justify-end gap-3">
          {msg && <span className="text-[13px] text-ink-2">{msg}</span>}
          {onDone && <button onClick={onDone} className="text-[13px] font-semibold text-ink-2">Cancel</button>}
          {dirty && (
            <button onClick={() => save()} disabled={pending} className="h-9 rounded-full bg-forest-800 px-4 text-[13px] font-semibold text-cream-50 disabled:opacity-60">
              {pending ? "Saving…" : flavour ? "Save" : "Add flavour"}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
