import type { Metadata } from "next";
import { ShopView } from "@/components/shop/shop-view";
import { Footer } from "@/components/footer";
import { getProducts } from "@/lib/queries";

export const metadata: Metadata = { title: "Brownies" };

export default async function BrowniesPage() {
  const products = await getProducts("brownies");
  return (
    <>
      <ShopView category="brownies" products={products} />
      <Footer />
    </>
  );
}
