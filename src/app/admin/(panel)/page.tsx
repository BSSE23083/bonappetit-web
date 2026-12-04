import Link from "next/link";
import { Suspense } from "react";
import { AlertCircle, ArrowRight, Banknote, Cake, Clock, ListOrdered, Sparkles } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { dashboard } from "@/lib/admin-data";
import { prettyDate, weekday } from "@/lib/dates";
import { rs } from "@/lib/data";
import { Card, PageHead, Pill, Skeleton } from "@/components/admin/ui";
import { TakingOrdersToggle } from "@/components/admin/controls";

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  await requireAdmin();
  const d = await dashboard();
  const max = Math.max(1, ...d.week.map((w) => w.total));
  const attention = [
    d.newCount && { href: "/admin/orders?status=Placed", icon: AlertCircle, tone: "warning", a: `${d.newCount} new order${d.newCount === 1 ? "" : "s"} to confirm`, b: "Customers are waiting for confirmation" },
    d.pendingRequests && { href: "/admin/requests?status=Quote%20pending", icon: Sparkles, tone: "warning", a: `${d.pendingRequests} custom request${d.pendingRequests === 1 ? "" : "s"} need a quote`, b: `Contact them within ${d.settings.quoteHours} hours` },
    ...d.expiringQuotes.map((r) => ({ href: `/admin/requests/${r.code}`, icon: Clock, tone: "danger", a: `Quote ${r.code} expires soon`, b: "Follow up with the customer on WhatsApp" })),
    d.bankToVerify && { href: "/admin/orders", icon: Banknote, tone: "info", a: `${d.bankToVerify} bank transfer${d.bankToVerify === 1 ? "" : "s"} to verify`, b: "Mark them paid once received" },
  ].filter(Boolean) as { href: string; icon: typeof Clock; tone: string; a: string; b: string }[];

  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead title="Dashboard" sub={`${prettyDate(d.today, { weekday: "long", day: "numeric", month: "long" })}`} />

      <div className="mb-5 flex flex-wrap items-center gap-4 rounded-[20px] bg-forest-800 p-5 text-cream-50">
        <span className={`size-3 rounded-full ${d.settings.takingOrders ? "bg-success-bg" : "bg-berry-600"}`} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{d.settings.takingOrders ? "Taking orders" : "Orders paused"}</p>
          <p className="text-[14px] text-forest-100">{d.settings.takingOrders ? "Customers can place orders on the website." : "The shop shows a message and checkout is closed."}</p>
        </div>
        <TakingOrdersToggle initial={d.settings.takingOrders} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Stat icon={ListOrdered} value={String(d.todayOrders.length)} label="Orders due today" sub={d.newCount ? `${d.newCount} need confirming` : "All confirmed"} warn={!!d.newCount} />
        <Stat icon={Banknote} value={rs(d.revenueToday)} label="Due today" sub={`${rs(d.collectedToday)} collected`} />
        <Stat icon={Sparkles} value={String(d.pendingRequests)} label="Quotes to send" sub={d.expiringQuotes.length ? `${d.expiringQuotes.length} expiring soon` : "Up to date"} warn={!!d.pendingRequests} />
        <Stat icon={Cake} value={`${d.capacity.booked} / ${d.capacity.limit}`} label="Cakes booked today" sub={d.capacity.closed ? "Closed today" : `${Math.max(0, d.capacity.limit - d.capacity.booked)} slots left`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_380px]">
        <Card title="Sales · last 7 days" action={<span className="text-[14px] text-ink-2">{rs(d.week.reduce((s, w) => s + w.total, 0))}</span>}>
          <div className="flex h-52 items-end gap-3">
            {d.week.map((w, i) => (
              <div key={w.day} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[11px] text-ink-3">{w.total ? rs(w.total).replace("Rs ", "") : ""}</span>
                <div
                  className={`w-full rounded-lg ${i === 6 ? "bg-forest-800" : "bg-forest-100"}`}
                  style={{ height: `${Math.max(4, (w.total / max) * 160)}px` }}
                  title={`${w.n} orders`}
                />
                <span className={`text-[12px] ${i === 6 ? "font-bold text-forest-800" : "text-ink-2"}`}>{weekday(w.day)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Needs your attention">
          {attention.length === 0 ? (
            <p className="text-[15px] text-ink-2">Nothing waiting. Nice work!</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {attention.map((a) => (
                <li key={a.a}>
                  <Link href={a.href} className={`flex items-center gap-3 rounded-2xl p-3.5 ${a.tone === "danger" ? "bg-berry-50" : a.tone === "info" ? "bg-info-bg" : "bg-warning-bg"}`}>
                    <a.icon className={`size-5 shrink-0 ${a.tone === "danger" ? "text-berry-600" : a.tone === "info" ? "text-info" : "text-warning"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">{a.a}</span>
                      <span className="block text-[13px] text-ink-2">{a.b}</span>
                    </span>
                    <ArrowRight className="size-4" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4" title="Today’s bake & pickup plan" action={<Link href="/admin/orders?scope=today" className="text-[14px] font-semibold text-forest-800">All today</Link>}>
        {d.todayOrders.length === 0 ? (
          <p className="text-[15px] text-ink-2">No orders due today.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto md:-mx-6">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <thead className="bg-cream-100 text-[12px] uppercase tracking-wide text-ink-2">
                <tr>
                  <th className="px-5 py-2.5 md:px-6">Slot</th>
                  <th className="px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5">Items</th>
                  <th className="px-3 py-2.5">Payment</th>
                  <th className="px-5 py-2.5 md:px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {d.todayOrders.map((o) => (
                  <tr key={o.code} className="hover:bg-cream-50">
                    <td className="px-5 py-3 font-semibold md:px-6">{o.slot}</td>
                    <td className="px-3 py-3">
                      <Link href={`/admin/orders/${o.code}`} className="font-semibold text-forest-800 hover:underline">{o.code}</Link>
                      <span className="block text-[13px] text-ink-2">{o.customerName}</span>
                    </td>
                    <td className="max-w-[280px] truncate px-3 py-3">{o.lines.map((l) => `${l.name} · ${l.sizeLabel}${l.qty > 1 ? ` ×${l.qty}` : ""}`).join(", ")}</td>
                    <td className="px-3 py-3">{o.paid ? "Paid" : o.payment === "cod" ? "COD" : "Bank · check"}</td>
                    <td className="px-5 py-3 md:px-6"><Pill status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="mt-4" title="Latest orders" action={<Link href="/admin/orders" className="text-[14px] font-semibold text-forest-800">All orders</Link>}>
        {d.recent.length === 0 ? (
          <p className="text-[15px] text-ink-2">No orders yet. They’ll appear here as soon as customers check out.</p>
        ) : (
          <ul className="divide-y divide-line">
            {d.recent.map((o) => (
              <li key={o.code}>
                <Link href={`/admin/orders/${o.code}`} className="flex items-center gap-3 py-3 hover:bg-cream-50">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{o.code} · {o.customerName}</span>
                    <span className="block text-[13px] text-ink-2">{prettyDate(o.date)} · {o.slot} · {rs(o.total)}</span>
                  </span>
                  <Pill status={o.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Stat({ icon: Icon, value, label, sub, warn }: { icon: typeof Cake; value: string; label: string; sub: string; warn?: boolean }) {
  return (
    <div className="rounded-[20px] border border-line bg-white p-4 md:p-5">
      <span className="grid size-10 place-items-center rounded-xl bg-forest-50"><Icon className="size-5 text-forest-800" /></span>
      <p className="mt-3 text-[24px] font-bold leading-none md:text-[28px]">{value}</p>
      <p className="mt-1.5 text-[13px] text-ink-2 md:text-[14px]">{label}</p>
      <p className={`mt-1 text-[12px] font-semibold ${warn ? "text-warning" : "text-success"}`}>{sub}</p>
    </div>
  );
}
