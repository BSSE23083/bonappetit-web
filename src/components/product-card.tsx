"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import clsx from "clsx";
import { memo } from "react";
import { type Product, productHref, rs } from "@/lib/data";
import { SaveButton } from "@/components/save-button";
import { useStore } from "@/lib/store";

export function ProductImage({
  image,
  alt,
  sizes,
  className,
  priority,
  eager,
}: {
  image: Product["images"][number];
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  /** On screen from the start: don't wait to load it. */
  eager?: boolean;
}) {
  return (
    <Image
      src={image.src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      loading={eager ? "eager" : undefined}
      className={clsx("object-cover", className)}
      style={{ objectPosition: image.position ?? "center", scale: image.zoom ?? 1 }}
    />
  );
}

/** The whole card leads to the cake; the heart and the button sit above that link. */
export const ProductCard = memo(function ProductCard({ product, sizes = "(min-width: 768px) 282px, 68vw", eager }: { product: Product; sizes?: string; eager?: boolean }) {
  const { flavoursFor } = useStore();
  const from = product.sizes.find((s) => s.available !== false) ?? product.sizes[0];
  const flavours = flavoursFor(product.flavourIds);

  return (
    <article className="group @container relative flex h-full flex-col">
      <div className="relative aspect-[282/320] overflow-hidden rounded-[20px] bg-cream-200 transition-shadow duration-500 group-hover:shadow-[0_22px_40px_-18px_rgb(23_59_53/0.45)] md:rounded-[24px]">
        <div className="absolute inset-0 transition-transform duration-700 ease-out-soft group-hover:scale-105">
          <ProductImage image={product.images[0]} alt="" sizes={sizes} eager={eager} />
        </div>
        {product.badge && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-forest-900 px-3 py-1.5 text-[12px] font-semibold leading-none text-cream-50">{product.badge}</span>
        )}
      </div>
      <h3 className="font-display mt-3 line-clamp-2 text-[17px] font-bold leading-[1.2] text-ink md:text-[20px]">
        <Link href={productHref(product)} className="after:absolute after:inset-0 after:rounded-[20px]">
          {product.name}
        </Link>
      </h3>
      <p className="mt-1 text-[13px] leading-snug text-ink-2">
        {product.category === "cakes" ? `From ${from.label} · ${flavours.length} flavours` : product.short}
      </p>
      {/* Narrow cards: price above a full-width button. Wide ones: side by side. */}
      <div className="mt-auto flex flex-col gap-2.5 pt-2.5 @[230px]:flex-row @[230px]:items-center @[230px]:justify-between">
        <p className="whitespace-nowrap text-[16px] font-bold text-ink">
          <span className="text-[13px] font-medium text-ink-2">From </span>
          {rs(from.price)}
        </p>
        <Link
          href={productHref(product)}
          aria-label={`Order ${product.name}`}
          className="relative flex h-11 items-center justify-center gap-1.5 rounded-full bg-forest-800 px-5 text-[14px] font-semibold text-cream-50 transition-colors hover:bg-forest-900"
        >
          Order <ArrowRight className="size-4" />
        </Link>
      </div>
      <SaveButton slug={product.slug} name={product.name} className="absolute right-2 top-2 size-11" />
    </article>
  );
});
