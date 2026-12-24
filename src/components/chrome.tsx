"use client";

import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useSyncExternalStore } from "react";
import { useDocked } from "@/lib/intro";

const WIDE = "(min-width: 768px)";
const onWidth = (fn: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
};

export function ScrollProgress() {
  // Not even mounted on phones: it would be recalculated on every step of a scroll.
  const wide = useSyncExternalStore(onWidth, () => window.matchMedia(WIDE).matches, () => false);
  return wide ? <Bar /> : null;
}

/** Thin rose progress bar at the very top of the page. Not on phones: Safari would tint its top bar with it. */
function Bar() {
  const { docked, home, end } = useDocked();
  const { scrollY, scrollYProgress } = useScroll();
  // On the home page the bar starts counting after the cake opening.
  const progress = useTransform(() => {
    const p = scrollYProgress.get();
    const y = scrollY.get();
    if (!home || !p) return p;
    return Math.max(0, (y - end.current) / Math.max(1, y / p - end.current));
  });
  const scaleX = useSpring(progress, { stiffness: 140, damping: 30, mass: 0.3 });
  return <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-rose-400" style={{ scaleX, visibility: docked ? "visible" : "hidden" }} />;
}
