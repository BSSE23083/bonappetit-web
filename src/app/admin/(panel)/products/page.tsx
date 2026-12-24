import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { Pencil, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listProductsAdmin } from "@/lib/admin-data";
import { rs } from "@/lib/data";
import { PageHead, Skeleton, Tabs } from "@/components/admin/ui";
import { ProductActiveToggle } from "@/components/admin/controls";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage(props: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Products {...props} />
    </Suspense>
  );
}

async function Products({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const sp = await searchParams;
  const cat = sp.cat === "brownies" ? "brownies" : "cakes";
  const all = await listProductsAdmin();
  const rows = all.filter((p) => p.category === cat);
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead title="Products" sub="Switch a product off to hide it from the shop without deleting it.">
        <Link href={`/admin/products/new?cat=${cat}`} className="btn-shine inline-flex h-11 items-center gap-2 rounded-full bg-forest-800 px-5 text-[14px] font-semibold text-cream-50">
          <Plus className="size-4" /> Add product
        </Link>
      </PageHead>
      <Tabs
        active={cat}
        items={[
          { label: "Cakes", value: "cakes", href: "/admin/products?cat=cakes", count: all.filter((p) => p.category === "cakes").length },
          { label: "Brownies", value: "brownies", href: "/admin/products?cat=brownies", count: all.filter((p) => p.category === "brownies").length },
        ]}
      />
      <ul className="overflow-hidden rounded-[20px] border border-line bg-white">
        {rows.map((p, i) => {
          const prices = p.sizes.map((s) => s.price);
          return (
            <li key={p.slug} className={`flex items-center gap-3 p-3 sm:gap-4 sm:p-4 ${i ? "border-t border-line" : ""}`}>
              <span className={`relative size-16 shrink-0 overflow-hidden rounded-xl bg-cream-200 ${p.active ? "" : "opacity-50"}`}>
                {p.images[0] && <Image src={p.images[0].src} alt="" fill sizes="64px" className="object-cover" style={{ objectPosition: p.images[0].position ?? "center", scale: p.images[0].zoom ?? 1 }} />}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/products/${p.slug}`} className={`block leading-snug font-semibold hover:underline ${p.active ? "" : "text-ink-3"}`}>
                  {p.name}
                </Link>
                <p className="text-[13px] text-ink-2">
                  <span className="hidden sm:inline">{p.sizes.map((s) => s.label).join(", ")} · </span>{prices.length ? `${rs(Math.min(...prices))}${prices.length > 1 ? ` – ${rs(Math.max(...prices)).replace("Rs ", "")}` : ""}` : "no sizes"}
                </p>
                <p className="hidden text-[12px] text-ink-2 sm:block">
                  {p.badge ? `${p.badge} · ` : ""}
                  {p.category === "cakes" ? `${p.occasions.length ? p.occasions.join(", ") : "no occasion"}` : "brownies"}{p.active ? "" : " · hidden"}
                </p>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ProductActiveToggle slug={p.slug} initial={p.active !== false} />
                <span className="text-[12px] text-ink-2">{p.active ? "On sale" : "Hidden"}</span>
              </div>
              <Link href={`/admin/products/${p.slug}`} aria-label={`Edit ${p.name}`} className="grid size-11 shrink-0 place-items-center rounded-full border border-line hover:border-line-strong">
                <Pencil className="size-4" />
              </Link>
            </li>
          );
        })}
        {rows.length === 0 && <li className="p-8 text-center text-ink-2">No products yet.</li>}
      </ul>
    </div>
  );
}
