import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChevronLeft, MapPin, MessageCircle, Phone, Printer } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getOrderAdmin } from "@/lib/admin-data";
import { normalizeCode } from "@/lib/codes";
import { prettyDate, prettyDateTime } from "@/lib/dates";
import { rs } from "@/lib/data";
import { Card, Pill, Skeleton, waTo } from "@/components/admin/ui";
import { StatusButtons } from "@/components/admin/controls";
import { PrintButton } from "@/components/admin/print-button";

export const metadata: Metadata = { title: "Order" };

export default function OrderPage({ params }: PageProps<"/admin/orders/[code]">) {
  return <Suspense fallback={<Skeleton />}>{params.then(({ code }) => <OrderDetail code={code} />)}</Suspense>;
}

const STATUS_MSG: Record<string, string> = {
  Placed: "we’ve received your order",
  Confirmed: "your order is confirmed",
  Baking: "your order is being baked right now",
  Ready: "your order is ready",
  "Out for delivery": "your order is on its way",
  Delivered: "your order has been delivered. Enjoy!",
  Cancelled: "your order has been cancelled",
};

async function OrderDetail({ code }: { code: string }) {
  await requireAdmin();
  const data = await getOrderAdmin(normalizeCode(code));
  if (!data) notFound();
  const { order: o, previousOrders } = data;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  const msg = `Hi ${o.customerName.split(" ")[0]}! Bon Appétit here: ${STATUS_MSG[o.status]} (#${o.code}).${site ? ` Track it here: ${site}/order/${o.code}` : ""}`;

  return (
    <div className="mx-auto max-w-[1080px]">
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-[14px] font-semibold text-forest-800 print:hidden">
        <ChevronLeft className="size-4" /> All orders
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[32px] font-bold text-forest-900">#{o.code}</h1>
        <Pill status={o.status} />
        <span className="text-[14px] text-ink-2">Placed {prettyDateTime(o.createdAt)}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4">
          <Card title={`Items · ${o.lines.reduce((s, l) => s + l.qty, 0)}`}>
            <ul className="divide-y divide-line">
              {o.lines.map((l, i) => (
                <li key={i} className="flex gap-4 py-3">
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-cream-200">
                    <Image src={l.image.src} alt="" fill sizes="64px" className="object-cover" style={{ objectPosition: l.image.position ?? "center", scale: l.image.zoom ?? 1 }} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3">
                      <p className="font-semibold">{l.name}{l.qty > 1 ? ` ×${l.qty}` : ""}</p>
                      <p className="font-semibold">{rs(l.unitPrice * l.qty)}</p>
                    </div>
                    <p className="text-[14px] text-ink-2">{[l.sizeLabel, l.flavour, l.eggless ? "EGGLESS" : ""].filter(Boolean).join(" · ")}</p>
                    {l.message && <p className="mt-1.5 inline-block rounded-lg bg-rose-100 px-2.5 py-1 text-[15px] font-semibold text-berry-600">“{l.message}”</p>}
                  </div>
                </li>
              ))}
            </ul>
            {o.notes && <p className="mt-3 rounded-xl bg-warning-bg p-3 text-[14px] text-warning">Customer note: “{o.notes}”</p>}
            <dl className="mt-4 space-y-1 border-t border-line pt-3 text-[14px]">
              <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd>{rs(o.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-2">{o.method === "delivery" ? "Delivery" : "Pickup"}</dt><dd>{o.delivery ? rs(o.delivery) : "Free"}</dd></div>
              <div className="flex justify-between text-[16px] font-bold"><dt>Total</dt><dd>{rs(o.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-2">Payment</dt><dd className={o.paid ? "font-semibold text-success" : "font-semibold text-warning"}>{o.payment === "cod" ? "Cash on delivery" : "Bank transfer"} · {o.paid ? "Paid" : "Unpaid"}</dd></div>
            </dl>
          </Card>

          <Card title={o.method === "delivery" ? "Delivery" : "Pickup"}>
            <p className="text-[17px] font-semibold">{prettyDate(o.date, { weekday: "long", day: "numeric", month: "long" })} · {o.slot}</p>
            {o.address && (
              <p className="mt-2 flex gap-2 text-[15px]">
                <MapPin className="mt-0.5 size-4 shrink-0 text-forest-800" />
                <span>{o.address}</span>
              </p>
            )}
            {o.address && (
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address)}`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[14px] font-semibold text-forest-800 hover:underline print:hidden">
                Open in Maps
              </a>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4 print:hidden">
          <Card title="Customer">
            <p className="text-[17px] font-semibold">{o.customerName}</p>
            <p className="text-[14px] text-ink-2">+{o.phone} · {previousOrders ? `${previousOrders + 1}th order` : "First order"}</p>
            <div className="mt-4 flex flex-col gap-2">
              <a href={waTo(o.phone, msg)} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#1f4a43] px-4 text-[14px] font-semibold text-cream-50">
                <MessageCircle className="size-4" /> Send status on WhatsApp
              </a>
              <a href={`tel:+${o.phone}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-forest-800 px-4 text-[14px] font-semibold text-forest-800">
                <Phone className="size-4" /> Call
              </a>
            </div>
            <p className="mt-2 text-[12px] text-ink-3">The WhatsApp message is pre-written with the current status and tracking link.</p>
          </Card>
          <Card title="Next step">
            <StatusButtons code={o.code} method={o.method} status={o.status} paid={o.paid} payment={o.payment} />
          </Card>
          <PrintButton>
            <Printer className="size-4" /> Print kitchen ticket
          </PrintButton>
        </div>
      </div>
    </div>
  );
}
