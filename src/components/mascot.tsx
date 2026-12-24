"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { useDocked } from "@/lib/intro";
import { useStore } from "@/lib/store";

/**
 * Cupcake helper that peeks in from the right edge after the first
 * scroll. Tapping the pill opens WhatsApp; × hides it for the session.
 */
export function Mascot() {
  const pathname = usePathname();
  const { wa } = useStore();
  const { home, end } = useDocked();
  const { scrollY } = useScroll();
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setShow(y > (home ? end.current + 700 : 420)));
  const quietPage = pathname.startsWith("/custom");
  const visible = show && !dismissed && !quietPage;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed bottom-[92px] right-0 z-30 flex items-end md:bottom-6"
          initial={{ x: 160 }}
          animate={{ x: 0 }}
          exit={{ x: 180 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
        >
          <motion.div
            className="relative mb-6 mr-1 flex items-center"
            initial={{ opacity: 0, scale: 0.6, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ delay: 0.35, type: "spring", stiffness: 380, damping: 20 }}
          >
            <motion.a
              href={wa()}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.94 }}
              className="btn-shine inline-flex h-11 items-center gap-2 rounded-full bg-forest-800 pl-4 pr-5 text-[14px] font-semibold text-cream-50 shadow-[0_10px_24px_-10px_rgb(23_59_53/0.7)]"
            >
              <MessageCircle className="size-4" /> Questions? WhatsApp us
            </motion.a>
            <button
              onClick={() => setDismissed(true)}
              aria-label="Hide helper"
              className="absolute -left-2 -top-2 grid size-6 place-items-center rounded-full bg-forest-900 text-cream-50 shadow"
            >
              <X className="size-3" />
            </button>
          </motion.div>
          <motion.div
            animate={{ rotate: [0, -6, 0, -4, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 2.2, ease: "easeInOut" }}
            style={{ originX: 1, originY: 1 }}
          >
            <Image src="/images/mascot.svg" alt="" width={66} height={124} className="h-[112px] w-auto md:h-[124px]" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
