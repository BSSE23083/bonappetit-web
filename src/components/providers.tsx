"use client";

import { MotionConfig } from "motion/react";

/** Scrolling is left to the browser on purpose: it stays smooth even when the page is busy. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </MotionConfig>
  );
}
