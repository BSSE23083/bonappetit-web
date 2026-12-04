import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getProductAdmin, listFlavoursAdmin } from "@/lib/admin-data";
import { Skeleton } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage({ params }: PageProps<"/admin/products/[slug]">) {
  return <Suspense fallback={<Skeleton />}>{params.then(({ slug }) => <Edit slug={slug} />)}</Suspense>;
}

async function Edit({ slug }: { slug: string }) {
  await requireAdmin();
  const [product, flavours] = await Promise.all([getProductAdmin(slug), listFlavoursAdmin()]);
  if (!product) notFound();
  return <ProductForm product={product} flavours={flavours} category={product.category} />;
}
