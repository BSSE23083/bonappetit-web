import type { Metadata } from "next";
import { ShopView } from "@/components/shop/shop-view";
import { Footer } from "@/components/footer";
import { getProducts } from "@/lib/queries";

export const metadata: Metadata = { title: "Cakes" };

export default async function CakesPage() {
  const products = await getProducts("cakes");
  return (
    <>
      <ShopView category="cakes" products={products} />
      <Footer />
    </>
  );
}
