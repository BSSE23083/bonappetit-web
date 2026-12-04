import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/shop/product-view";
import { Footer } from "@/components/footer";
import { getProduct, getProducts } from "@/lib/queries";

export async function generateStaticParams() {
  const products = await getProducts("cakes");
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/cakes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  return { title: p?.name ?? "Cake" };
}

async function Content({ slug }: { slug: string }) {
  const product = await getProduct(slug);
  if (!product || product.category !== "cakes") notFound();
  const related = (await getProducts()).filter((p) => p.slug !== slug).slice(0, 4);
  return <ProductView product={product} related={related} />;
}

export default function CakePage({ params }: PageProps<"/cakes/[slug]">) {
  return (
    <>
      <Suspense fallback={<div className="min-h-[90vh]" />}>{params.then(({ slug }) => <Content slug={slug} />)}</Suspense>
      <Footer />
    </>
  );
}
