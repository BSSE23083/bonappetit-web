import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { listRequests } from "@/lib/admin-data";
import { prettyDate, prettyDateTime } from "@/lib/dates";
import { rs } from "@/lib/data";
import { Empty, PageHead, Pill, Skeleton, Tabs } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Custom requests" };

export default function RequestsPage(props: PageProps<"/admin/requests">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Requests {...props} />
    </Suspense>
  );
}

async function Requests({ searchParams }: PageProps<"/admin/requests">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "Quote pending";
  const { rows, counts } = await listRequests(status);
  const href = (s: string) => `/admin/requests?status=${encodeURIComponent(s)}`;
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead title="Custom requests" sub="Reference photos and details from customers. Send a quote, they accept online." />
      <Tabs
        active={status}
        items={[
          { label: "Needs quote", value: "Quote pending", href: href("Quote pending"), count: counts["Quote pending"] ?? 0 },
          { label: "Quote sent", value: "Quote sent", href: href("Quote sent"), count: counts["Quote sent"] ?? 0 },
          { label: "Accepted", value: "Accepted", href: href("Accepted"), count: counts.Accepted ?? 0 },
          { label: "Declined", value: "Declined", href: href("Declined") },
          { label: "All", value: "all", href: href("all") },
        ]}
      />
      {rows.length === 0 ? (
        <Empty title="Nothing here" body="New requests from the Custom cakes page will appear here." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.code}>
              <Link href={`/admin/requests/${r.code}`} className="flex gap-4 rounded-[20px] border border-line bg-white p-4 transition-shadow hover:shadow-[var(--shadow-card)]">
                <span className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-cream-200">
                  {r.photos[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.photos[0]} alt="" className="size-full object-cover" />
                  )}
                  {r.photos.length > 1 && <span className="absolute bottom-1 right-1 rounded-full bg-ink/70 px-1.5 text-[11px] font-bold text-cream-50">+{r.photos.length - 1}</span>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-bold">{r.code}</span>
                    <Pill status={r.status} />
                  </span>
                  <span className="mt-1 block text-[15px] font-semibold">{r.occasion} · {r.size} · {r.tiers}</span>
                  <span className="block text-[13px] text-ink-2">For {prettyDate(r.date)} · {r.flavour}{r.budget ? ` · ${r.budget}` : ""}</span>
                  <span className="mt-1 block text-[12px] text-ink-3">
                    Received {prettyDateTime(r.createdAt)}
                    {r.quote ? ` · Quote ${rs(r.quote.total)}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
