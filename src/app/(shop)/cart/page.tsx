import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";
import { Footer } from "@/components/footer";

export const metadata: Metadata = { title: "Your cart" };

export default function CartPage() {
  return (
    <>
      <CartView />
      <Footer />
    </>
  );
}
