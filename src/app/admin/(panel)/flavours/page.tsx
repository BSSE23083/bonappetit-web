import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { listFlavoursAdmin } from "@/lib/admin-data";
import { PageHead, Skeleton } from "@/components/admin/ui";
import { FlavourEditor } from "@/components/admin/flavour-editor";

export const metadata: Metadata = { title: "Flavours" };

export default function FlavoursPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Flavours />
    </Suspense>
  );
}

async function Flavours() {
  await requireAdmin();
  const flavours = await listFlavoursAdmin();
  return (
    <div className="mx-auto max-w-[980px]">
      <PageHead title="Flavours" sub="Flavours are shared by every design. Pick which ones each product offers on its edit page." />
      <div className="grid items-start gap-6 md:grid-cols-2">
        <FlavourEditor title="Cake flavours" kind="cake" flavours={flavours.filter((f) => f.kind === "cake")} />
        <FlavourEditor title="Brownie flavours" kind="brownie" flavours={flavours.filter((f) => f.kind === "brownie")} />
      </div>
    </div>
  );
}
