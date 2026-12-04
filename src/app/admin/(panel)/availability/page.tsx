import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { monthAvailability } from "@/lib/admin-data";
import { todayISO } from "@/lib/dates";
import { PageHead, Skeleton } from "@/components/admin/ui";
import { AvailabilityCalendar } from "@/components/admin/availability-calendar";

export const metadata: Metadata = { title: "Availability" };

export default function AvailabilityPage(props: PageProps<"/admin/availability">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Availability {...props} />
    </Suspense>
  );
}

async function Availability({ searchParams }: PageProps<"/admin/availability">) {
  await requireAdmin();
  const sp = await searchParams;
  const today = todayISO();
  const month = typeof sp.m === "string" && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : today.slice(0, 7);
  const data = await monthAvailability(month);
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead title="Availability & capacity" sub="Control how many cakes you take each day, close days off, and stop custom orders on busy dates." />
      <AvailabilityCalendar month={month} today={today} {...data} />
    </div>
  );
}
