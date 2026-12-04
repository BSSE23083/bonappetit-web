"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { motion } from "motion/react";
import { saveSettings } from "@/app/admin/actions";
import type { ShopSettings } from "@/db/schema";
import { Card, Field, inputCls } from "./ui";
import { Toggle } from "./controls";

export function SettingsForm({ s }: { s: ShopSettings }) {
  const router = useRouter();
  const [taking, setTaking] = useState(s.takingOrders);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const submit = (form: FormData) =>
    start(async () => {
      form.set("takingOrders", String(taking));
      const r = await saveSettings(form);
      setMsg(r.ok ? { ok: true, text: r.message ?? "Saved" } : { ok: false, text: r.error });
      router.refresh();
    });

  return (
    <form action={submit} className="flex flex-col gap-4 pb-24">
      <Card title="Shop status">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="font-semibold">{taking ? "Taking orders" : "Orders paused"}</p>
            <p className="text-[13px] text-ink-2">Pause for holidays or when you’re fully booked. Customers see a notice and checkout is closed.</p>
          </div>
          <Toggle on={taking} onChange={setTaking} label="Taking orders" />
        </div>
      </Card>

      <Card title="Orders & capacity">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Order notice (days)" hint="1 = customers can pick up from tomorrow">
            <input name="orderNoticeDays" inputMode="numeric" defaultValue={s.orderNoticeDays ?? 1} className={inputCls} />
          </Field>
          <Field label="Max cakes per day" hint="Default for every day; override days in Availability">
            <input name="dailyCakeLimit" inputMode="numeric" defaultValue={s.dailyCakeLimit} className={inputCls} />
          </Field>
          <Field label="Pickup time slots" hint="One per line" className="sm:col-span-2">
            <textarea name="slots" rows={5} defaultValue={s.slots.join("\n")} className={`${inputCls} h-auto resize-y py-2.5`} />
          </Field>
        </div>
      </Card>

      <Card title="Pickup">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pickup address" hint="Shown to every customer. There is no delivery." className="sm:col-span-2">
            <input name="pickupAddress" defaultValue={s.pickupAddress} className={inputCls} />
          </Field>
        </div>
      </Card>

      <Card title="Custom cakes">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Minimum notice (days)">
            <input name="customNoticeDays" inputMode="numeric" defaultValue={s.customNoticeDays} className={inputCls} />
          </Field>
          <Field label="Minimum size (lb)">
            <input name="customMinLb" inputMode="numeric" defaultValue={s.customMinLb} className={inputCls} />
          </Field>
          <Field label="Team contacts within (hours)" hint="Promised to customers">
            <input name="quoteHours" inputMode="numeric" defaultValue={s.quoteHours} className={inputCls} />
          </Field>
          <Field label="Advance to book (%)">
            <input name="advancePercent" inputMode="numeric" defaultValue={s.advancePercent} className={inputCls} />
          </Field>
        </div>
      </Card>

      <Card title="Payments & contact">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="WhatsApp number" hint="With country code, digits only, e.g. 923227776944. New orders are sent here.">
            <input name="whatsappNumber" inputMode="tel" defaultValue={s.whatsappNumber} className={inputCls} />
          </Field>
          <Field label="Order alert email" hint="New orders and custom requests are emailed here">
            <input name="notifyEmail" type="email" defaultValue={s.notifyEmail} placeholder="you@example.com" className={inputCls} />
          </Field>
          <Field label="Phone (for calls)">
            <input name="phone" inputMode="tel" defaultValue={s.phone} className={inputCls} />
          </Field>
          <Field label="Instagram" hint="@handle or full link">
            <input name="instagram" defaultValue={s.instagram} className={inputCls} />
          </Field>
          <Field label="Opening hours">
            <input name="hours" defaultValue={s.hours} className={inputCls} />
          </Field>
          <Field label="Bank transfer details" hint="Shown after a customer chooses bank transfer" className="sm:col-span-2">
            <textarea name="bankDetails" rows={3} defaultValue={s.bankDetails} placeholder={"Bank name\nAccount title\nAccount / IBAN number"} className={`${inputCls} h-auto resize-y py-2.5`} />
          </Field>
        </div>
      </Card>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:left-[248px]">
        <div className="mx-auto flex max-w-[900px] items-center justify-end gap-3">
          {msg && <p className={`mr-auto text-[14px] font-medium ${msg.ok ? "text-success" : "text-berry-600"}`}>{msg.text}</p>}
          <motion.button whileTap={{ scale: 0.97 }} disabled={pending} className="btn-shine inline-flex h-12 items-center gap-2 rounded-full bg-forest-800 px-7 font-semibold text-cream-50 disabled:opacity-60">
            {pending && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
            Save settings
          </motion.button>
        </div>
      </div>
    </form>
  );
}
