import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/nav";

export const metadata: Metadata = { title: { default: "Baker panel", template: "%s · Baker panel" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-cream-50 lg:flex">
      <Suspense fallback={<div className="h-14 bg-forest-900 lg:h-dvh lg:w-[248px]" />}>
        <AdminNav />
      </Suspense>
      <main className="min-w-0 flex-1 px-4 pb-16 pt-6 md:px-8 md:pt-8">{children}</main>
    </div>
  );
}
