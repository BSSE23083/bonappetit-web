"use client";

import { motion } from "motion/react";
import { Heart } from "lucide-react";
import clsx from "clsx";
import { toggleSaved, useSaved } from "@/lib/saved";

export function SaveButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const on = useSaved().includes(slug);
  return (
    <motion.button
      type="button"
      aria-label={`Save ${name}`}
      aria-pressed={on}
      onClick={() => toggleSaved(slug)}
      whileTap={{ scale: 0.85 }}
      className={clsx("grid place-items-center rounded-full bg-white/95 shadow-sm", className)}
    >
      <Heart className={clsx("size-[18px] transition-colors", on ? "fill-berry-600 text-berry-600" : "text-ink")} />
    </motion.button>
  );
}
