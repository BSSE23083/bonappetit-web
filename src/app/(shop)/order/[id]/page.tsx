import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { OrderView, type PublicOrder } from "@/components/cart/order-view";
import { Footer } from "@/components/footer";
import { getDb, schema } from "@/db";
import { normalizeCode } from "@/lib/codes";
import { msSince } from "@/lib/dates";
import { orderCustomerText } from "@/lib/order-message";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

async function Content({ code }: { code: string }) {
  await connection();
  const db = await getDb();
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.code, normalizeCode(code))).limit(1);
  if (!o) notFound();
  const order: PublicOrder = {
    code: o.code,
    createdAt: o.createdAt.toISOString(),
    firstName: o.customerName.split(" ")[0],
    method: o.method,
    address: o.address,
    date: o.date,
    slot: o.slot,
    payment: o.payment,
    paid: o.paid,
    status: o.status,
    lines: o.lines,
    subtotal: o.subtotal,
    delivery: o.delivery,
    total: o.total,
    fresh: msSince(o.createdAt) < 15 * 60 * 1000,
    waText: orderCustomerText({ ...o, customerName: o.customerName }),
  };
  return <OrderView order={order} />;
}

export default function OrderPage({ params }: PageProps<"/order/[id]">) {
  return (
    <>
      <Suspense fallback={<div className="min-h-[70vh]" />}>{params.then(({ id }) => <Content code={id} />)}</Suspense>
      <Footer />
    </>
  );
}
