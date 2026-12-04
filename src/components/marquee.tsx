"use client";

import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  useReducedMotion,
} from "motion/react";
import { useRef } from "react";

const wrap = (min: number, max: number, v: number) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

/**
 * Tilted ticker strip. Drifts on its own and speeds up / reverses
 * with the user's scroll velocity.
 */
export function Marquee({ items, baseVelocity = -2.2 }: { items: string[]; baseVelocity?: number }) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 });
  const factor = useTransform(smooth, [0, 1000], [0, 4], { clamp: false });
  const dir = useRef(1);
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let move = dir.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < 0) dir.current = -1;
    else if (f > 0) dir.current = 1;
    move += dir.current * move * f;
    baseX.set(baseX.get() + move);
  });

  const row = (
    <div className="flex shrink-0 items-center">
      {items.map((t) => (
        <span key={t} className="flex items-center">
          <span className="px-6 text-[15px] font-extrabold uppercase tracking-[0.08em] text-cream-50 md:text-[18px]">{t}</span>
          <span className="size-2.5 rounded-full bg-rose-300" />
        </span>
      ))}
    </div>
  );

  return (
    <div className="relative overflow-hidden bg-cream-100 py-7 md:py-10" aria-label={items.join(", ")}>
      <div className="-mx-8 -rotate-2 bg-forest-900 py-3.5 shadow-[0_10px_30px_-12px_rgb(23_59_53/0.5)] md:py-4">
        <motion.div className="flex w-max" style={{ x }} aria-hidden>
          {row}
          {row}
          {row}
          {row}
        </motion.div>
      </div>
    </div>
  );
}
