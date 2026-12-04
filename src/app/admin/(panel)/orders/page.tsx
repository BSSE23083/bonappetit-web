import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listOrders } from "@/lib/admin-data";
import { prettyDate } from "@/lib/dates";
import { rs } from "@/lib/data";
import { Empty, PageHead, Pill, Skeleton, Tabs, inputCls } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage(props: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Orders {...props} />
    </Suspense>
  );
}

async function Orders({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "all";
  const q = typeof sp.q === "string" ? sp.q : "";
  const scope = typeof sp.scope === "string" ? sp.scope : status === "all" ? "upcoming" : "";
  const { rows, counts } = await listOrders({ status, q, scope });
  const href = (s: string, sc?: string) => `/admin/orders?status=${encodeURIComponent(s)}${sc ? `&scope=${sc}` : ""}`;

  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead title="Orders" sub="Tap an order to confirm it, move it along, or message the customer." />
      <Tabs
        active={scope === "today" ? "today" : status === "all" ? (scope === "upcoming" ? "upcoming" : "all") : status}
        items={[
          { label: "Today", value: "today", href: href("all", "today") },
          { label: "Upcoming", value: "upcoming", href: href("all", "upcoming") },
          { label: "New", value: "Placed", href: href("Placed"), count: counts.Placed ?? 0 },
          { label: "Confirmed", value: "Confirmed", href: href("Confirmed"), count: counts.Confirmed ?? 0 },
          { label: "Baking", value: "Baking", href: href("Baking"), count: counts.Baking ?? 0 },
          { label: "Ready", value: "Ready", href: href("Ready"), count: counts.Ready ?? 0 },
          { label: "Out", value: "Out for delivery", href: href("Out for delivery"), count: counts["Out for delivery"] ?? 0 },
          { label: "Delivered", value: "Delivered", href: href("Delivered") },
          { label: "Cancelled", value: "Cancelled", href: href("Cancelled") },
          { label: "All", value: "all", href: "/admin/orders?status=all&scope=all" },
        ]}
      />
      <form className="relative mb-5 max-w-[420px]" action="/admin/orders">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
        <input name="q" defaultValue={q} placeholder="Search code, name or phone" className={`${inputCls} pl-10`} />
        <input type="hidden" name="status" value="all" />
        <input type="hidden" name="scope" value="all" />
      </form>

      {rows.length === 0 ? (
        <Empty title="No orders here" body={q ? "Try another search." : "Orders will show up as customers check out."} />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-[20px] border border-line bg-white md:block">
            <table className="w-full text-left text-[14px]">
              <thead className="bg-cream-100 text-[12px] uppercase tracking-wide text-ink-2">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-3 py-3">Delivery</th>
                  <th className="px-3 py-3">Items</th>
                  <th className="px-3 py-3 text-right">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((o) => (
                  <tr key={o.code} className="group hover:bg-cream-50">
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/orders/${o.code}`} className="font-semibold text-forest-800 group-hover:underline">{o.code}</Link>
                      {o.status === "Placed" && <span className="ml-2 rounded-full bg-berry-600 px-1.5 py-0.5 text-[10px] font-bold text-cream-50">NEW</span>}
                      <span className="block text-[13px] text-ink-2">{o.customerName}</span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="block font-semibold">{prettyDate(o.date)}</span>
                      <span className="block text-[13px] text-ink-2">{o.method === "pickup" ? "Pickup · " : ""}{o.slot}</span>
                    </td>
                    <td className="max-w-[320px] truncate px-3 py-3.5">{o.lines.map((l) => `${l.name} · ${l.sizeLabel}${l.qty > 1 ? ` ×${l.qty}` : ""}`).join(", ")}</td>
                    <td className="px-3 py-3.5 text-right">
                      <span className="block font-bold">{rs(o.total)}</span>
                      <span className={`block text-[12px] ${o.paid ? "text-success" : "text-warning"}`}>{o.paid ? "Paid" : o.payment === "cod" ? "COD" : "Bank · check"}</span>
                    </td>
                    <td className="px-5 py-3.5"><Pill status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Mobile cards */}
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((o) => (
              <li key={o.code}>
                <Link href={`/admin/orders/${o.code}`} className={`block rounded-[18px] border bg-white p-4 ${o.status === "Placed" ? "border-warning" : "border-line"}`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold">{o.code}</span>
                    <Pill status={o.status} />
                  </div>
                  <p className="mt-1 text-[15px] font-semibold">{o.customerName}</p>
                  <p className="truncate text-[13px] text-ink-2">{o.lines.map((l) => `${l.name} · ${l.sizeLabel}`).join(", ")}</p>
                  <div className="mt-2 flex justify-between text-[13px]">
                    <span className="text-ink-2">{prettyDate(o.date)} · {o.slot}</span>
                    <span className="font-bold">{rs(o.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
