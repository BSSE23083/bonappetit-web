import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import { PageHead, Skeleton } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-[900px]">
      <PageHead title="Settings" sub="Shop rules, pickup, payments, order alerts and contact details. Changes show on the website right away." />
      <SettingsForm s={s} />
    </div>
  );
}
