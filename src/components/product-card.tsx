"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Check, Heart, Plus } from "lucide-react";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { type Product, productHref, rs } from "@/lib/data";
import { useCart } from "@/lib/cart";
import { useStore } from "@/lib/store";

export function ProductImage({
  image,
  alt,
  sizes,
  className,
  priority,
}: {
  image: Product["images"][number];
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={image.src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={clsx("object-cover", className)}
      style={{ objectPosition: image.position ?? "center", scale: image.zoom ?? 1 }}
    />
  );
}

export function ProductCard({ product, size = "md" }: { product: Product; size?: "md" | "lg" }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const [fav, setFav] = useState(false);
  const router = useRouter();
  const { flavoursFor } = useStore();
  const sizes = product.sizes.filter((s) => s.available !== false);
  const from = sizes[0] ?? product.sizes[0];
  const flavours = flavoursFor(product.flavourIds);

  const quickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    // Boxes need their mix chosen, so open the product instead.
    if (product.mixUpTo || !from) return router.push(productHref(product));
    add({
      slug: product.slug,
      category: product.category,
      name: product.name,
      image: product.images[0],
      sizeId: from.id,
      sizeLabel: from.label,
      flavourId: flavours[0]?.id,
      flavour: flavours[0]?.name,
      unitPrice: from.price + (flavours[0]?.surcharge ?? 0),
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <motion.article
      className="group relative"
      whileHover="hover"
      initial="rest"
      animate="rest"
    >
      <Link href={productHref(product)} className="block focus-visible:rounded-[24px]">
        <motion.div
          variants={{ rest: { y: 0 }, hover: { y: -6 } }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
          className={clsx(
            "relative overflow-hidden rounded-[20px] bg-cream-200 shadow-[0_1px_0_rgb(0_0_0/0.02)] transition-shadow duration-500 group-hover:shadow-[0_22px_40px_-18px_rgb(23_59_53/0.45)] md:rounded-[24px]",
            size === "lg" ? "aspect-[262/300]" : "aspect-[282/320]",
          )}
        >
          <motion.div
            className="absolute inset-0"
            variants={{ rest: { scale: 1 }, hover: { scale: 1.07 } }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <ProductImage image={product.images[0]} alt={product.name} sizes="(min-width: 768px) 282px, 50vw" />
          </motion.div>
          {product.badge && (
            <span className="sticker absolute left-3 top-3 rounded-full bg-forest-900 px-3 py-1.5 text-[11px] text-cream-50">
              {product.badge}
            </span>
          )}
        </motion.div>
        <div className="px-1 pt-3.5">
          <h3 className="font-display line-clamp-2 min-h-[2.4em] text-[17px] font-bold leading-[1.2] text-ink md:text-[21px]">
            {product.name}
          </h3>
          <p className="mt-1 truncate text-[13px] text-ink-2">
            {product.category === "cakes" ? `From ${from.label} · ${flavours.length} flavours` : product.short}
          </p>
          <div className="mt-2.5 flex items-center justify-between">
            <p className="text-[15px] font-bold md:text-[16px]">
              <span className="text-[12px] font-medium text-ink-3">from </span>
              {rs(from.price)}
            </p>
          </div>
        </div>
      </Link>

      <motion.button
        aria-label={fav ? "Remove from saved" : "Save"}
        onClick={() => setFav((f) => !f)}
        whileTap={{ scale: 0.8 }}
        className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-white/95 shadow-sm backdrop-blur"
      >
        <motion.span key={String(fav)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
          <Heart className={clsx("size-[18px]", fav ? "fill-berry-600 text-berry-600" : "text-ink")} />
        </motion.span>
      </motion.button>

      <motion.button
        onClick={quickAdd}
        aria-label={`Add ${product.name} to cart`}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.9 }}
        layout
        className={clsx(
          "absolute bottom-0.5 right-1 flex h-10 items-center justify-center gap-1.5 overflow-hidden rounded-full px-3.5 text-[13px] font-semibold text-cream-50 transition-colors md:h-11 md:px-4 md:text-[14px]",
          added ? "bg-success" : "bg-forest-800 hover:bg-forest-900",
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {added ? (
            <motion.span key="ok" className="flex items-center gap-1.5" initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }}>
              <Check className="size-4" strokeWidth={3} /> Added
            </motion.span>
          ) : (
            <motion.span key="add" className="flex items-center gap-1.5" initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }}>
              <Plus className="size-4" strokeWidth={2.5} /> {product.mixUpTo ? "Build" : "Add"}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </motion.article>
  );
}
