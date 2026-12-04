import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { listFlavoursAdmin } from "@/lib/admin-data";
import { Skeleton } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage(props: PageProps<"/admin/products/new">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <New {...props} />
    </Suspense>
  );
}

async function New({ searchParams }: PageProps<"/admin/products/new">) {
  await requireAdmin();
  const sp = await searchParams;
  const flavours = await listFlavoursAdmin();
  return <ProductForm flavours={flavours} category={sp.cat === "brownies" ? "brownies" : "cakes"} />;
}
