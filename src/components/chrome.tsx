"use client";

import Link from "next/link";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { Check } from "lucide-react";
import { useCart } from "@/lib/cart";

/** Thin rose progress bar at the very top of the page. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  return <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-rose-400" style={{ scaleX }} />;
}

/** "Added to cart" toast driven by the cart store. */
export function CartToast() {
  const { toast } = useCart();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[96px] z-50 flex justify-center px-4 md:bottom-8">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ y: 40, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className="pointer-events-auto flex w-full max-w-[380px] items-center gap-3 rounded-2xl bg-forest-900 px-4 py-3.5 text-cream-50 shadow-[0_18px_40px_-12px_rgb(23_59_53/0.7)]"
          >
            <motion.span
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 500, damping: 15 }}
              className="grid size-7 place-items-center rounded-full bg-rose-300 text-forest-900"
            >
              <Check className="size-4" strokeWidth={3} />
            </motion.span>
            <span className="flex-1 truncate text-[15px] font-semibold">{toast.text}</span>
            <Link href="/cart" className="text-[14px] font-semibold text-rose-300 hover:underline">
              View cart
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
