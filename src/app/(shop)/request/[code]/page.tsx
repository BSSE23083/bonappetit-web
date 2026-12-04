import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { RequestView, type PublicRequest } from "@/components/custom/request-view";
import { Footer } from "@/components/footer";
import { getDb, schema } from "@/db";
import { normalizeCode } from "@/lib/codes";
import { msSince } from "@/lib/dates";

export const metadata: Metadata = { title: "Your custom cake", robots: { index: false } };

async function Content({ code }: { code: string }) {
  await connection();
  const db = await getDb();
  const [r] = await db.select().from(schema.customRequests).where(eq(schema.customRequests.code, normalizeCode(code))).limit(1);
  if (!r) notFound();
  const expiresAt = r.quote ? new Date(new Date(r.quote.sentAt).getTime() + r.quote.validHours * 3600_000) : null;
  const data: PublicRequest = {
    code: r.code,
    status: r.status,
    occasion: r.occasion,
    size: r.size,
    tiers: r.tiers,
    flavour: r.flavour,
    eggless: r.eggless,
    date: r.date,
    message: r.message,
    notes: r.notes,
    photos: r.photos,
    quote: r.quote,
    expiresAt: expiresAt?.toISOString() ?? null,
    expired: !!expiresAt && msSince(expiresAt) > 0,
  };
  return <RequestView r={data} />;
}

export default function RequestPage({ params }: PageProps<"/request/[code]">) {
  return (
    <>
      <Suspense fallback={<div className="min-h-[70vh]" />}>{params.then(({ code }) => <Content code={code} />)}</Suspense>
      <Footer />
    </>
  );
}
