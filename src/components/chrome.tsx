"use client";

import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useDocked } from "@/lib/intro";

/** Thin rose progress bar at the very top of the page. Not on phones: Safari would tint its top bar with it. */
export function ScrollProgress() {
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
  return <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[60] hidden h-[3px] md:block origin-left bg-rose-400" style={{ scaleX, visibility: docked ? "visible" : "hidden" }} />;
}
