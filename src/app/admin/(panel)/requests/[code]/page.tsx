import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChevronLeft, MessageCircle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getRequestAdmin } from "@/lib/admin-data";
import { normalizeCode } from "@/lib/codes";
import { prettyDate, prettyDateTime } from "@/lib/dates";
import { getSettings } from "@/lib/queries";
import { Card, Pill, Skeleton, waTo } from "@/components/admin/ui";
import { QuoteBuilder } from "@/components/admin/quote-builder";
import { RequestStatusButton } from "@/components/admin/controls";

export const metadata: Metadata = { title: "Custom request" };

export default function RequestPage({ params }: PageProps<"/admin/requests/[code]">) {
  return <Suspense fallback={<Skeleton />}>{params.then(({ code }) => <Detail code={code} />)}</Suspense>;
}

async function Detail({ code }: { code: string }) {
  await requireAdmin();
  const [r, settings] = await Promise.all([getRequestAdmin(normalizeCode(code)), getSettings()]);
  if (!r) notFound();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  const link = `${site}/request/${r.code}`;
  const waText = r.quote
    ? `Hi${r.name ? ` ${r.name.split(" ")[0]}` : ""}! Your custom cake quote from Bon Appétit is ready (#${r.code}). You can view and accept it here: ${link}`
    : `Hi${r.name ? ` ${r.name.split(" ")[0]}` : ""}! Bon Appétit here about your custom cake request #${r.code}.`;

  return (
    <div className="mx-auto max-w-[1180px]">
      <Link href="/admin/requests" className="mb-4 inline-flex items-center gap-1 text-[14px] font-semibold text-forest-800">
        <ChevronLeft className="size-4" /> All requests
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[32px] font-bold text-forest-900">#{r.code}</h1>
        <Pill status={r.status} />
        <span className="text-[14px] text-ink-2">Received {prettyDateTime(r.createdAt)}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_460px]">
        <div className="flex flex-col gap-4">
          <Card title="Reference photos">
            {r.photos.length === 0 ? (
              <p className="text-[15px] text-ink-2">No photos, see the description.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {r.photos.map((p) => (
                  <a key={p} href={p} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-2xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p} alt="Reference" className="aspect-square w-full object-cover transition-transform hover:scale-105" />
                  </a>
                ))}
              </div>
            )}
            {r.notes && <p className="mt-4 rounded-xl bg-cream-100 p-4 text-[15px]">“{r.notes}”</p>}
          </Card>
          <Card title="Requested">
            <dl className="grid gap-x-6 gap-y-2.5 text-[15px] sm:grid-cols-2">
              {[
                ["Customer", r.name || "—"],
                ["Phone", `+${r.phone}`],
                ["Occasion", r.occasion],
                ["Size", `${r.size} · ${r.tiers}`],
                ["Flavour", `${r.flavour}${r.eggless ? " · EGGLESS" : ""}`],
                ["Date", prettyDate(r.date, { weekday: "long", day: "numeric", month: "long" })],
                ["Message", r.message || "—"],
                ["Budget", r.budget || "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 border-b border-line pb-2">
                  <dt className="text-ink-2">{k}</dt>
                  <dd className="text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={waTo(r.phone, waText)} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-forest-800 px-4 text-[14px] font-semibold text-cream-50">
                <MessageCircle className="size-4" /> {r.quote ? "Send quote link on WhatsApp" : "Message on WhatsApp"}
              </a>
              {r.status !== "Cancelled" && r.status !== "Accepted" && (
                <RequestStatusButton code={r.code} to="Cancelled" variant="danger">
                  Cancel request
                </RequestStatusButton>
              )}
              {r.status === "Accepted" && (
                <Link href="/admin/availability" className="inline-flex h-11 items-center rounded-full border-[1.5px] border-forest-800 px-4 text-[14px] font-semibold text-forest-800">
                  Check the calendar
                </Link>
              )}
            </div>
          </Card>
        </div>
        <QuoteBuilder
          code={r.code}
          status={r.status}
          initial={r.quote}
          defaults={{ advancePercent: settings.advancePercent, delivery: settings.deliveryFee, size: r.size, flavour: r.flavour }}
        />
      </div>
    </div>
  );
}
