import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CustomRequest } from "@/components/custom/custom-request";
import { Footer } from "@/components/footer";
import { getCustomInfo } from "@/app/actions/shop";

export const metadata: Metadata = { title: "Custom cakes" };

async function Form() {
  // Earliest date depends on today, so it's computed per request.
  await connection();
  const info = await getCustomInfo();
  return <CustomRequest earliest={info.earliest} />;
}

export default function CustomPage() {
  return (
    <>
      <Suspense fallback={<div className="min-h-[90vh] bg-rose-300/40" />}>
        <Form />
      </Suspense>
      <Footer />
    </>
  );
}
