import type { Metadata } from "next";
import { CustomRequest } from "@/components/custom/custom-request";
import { Footer } from "@/components/footer";

export const metadata: Metadata = { title: "Custom cakes" };

export default function CustomPage() {
  return (
    <>
      <CustomRequest />
      <Footer />
    </>
  );
}
