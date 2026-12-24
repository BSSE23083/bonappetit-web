"use client";

import { motion, useInView, type Variants } from "motion/react";
import { useRef } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fades and lifts content into view once. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 32,
  amount = 0.25,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  amount?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

const container: Variants = {
  hidden: {},
  show: (gap: number = 0.08) => ({ transition: { staggerChildren: gap } }),
};
const item: Variants = {
  hidden: { opacity: 0, y: 36, rotate: 0 },
  show: (rot: number = 0) => ({ opacity: 1, y: 0, rotate: rot, transition: { duration: 0.75, ease: EASE } }),
};

/** Staggers its <StaggerItem> children as they scroll into view. */
export function Stagger({
  children,
  className,
  gap = 0.08,
  amount = 0.2,
}: {
  children: React.ReactNode;
  className?: string;
  gap?: number;
  amount?: number;
}) {
  return (
    <motion.div
      className={className}
      variants={container}
      custom={gap}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  rotate = 0,
}: {
  children: React.ReactNode;
  className?: string;
  rotate?: number;
}) {
  return (
    <motion.div className={className} variants={item} custom={rotate}>
      {children}
    </motion.div>
  );
}

/** Splits a headline into words that slide up from behind a mask. */
export function SplitHeading({
  text,
  className,
  as = "h2",
  delay = 0,
  immediate = false,
}: {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3";
  delay?: number;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const show = immediate || inView;
  const Tag = motion[as];
  const words = text.split(" ");
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block -mb-[0.16em] overflow-hidden pb-[0.24em] align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: "110%", rotate: 4 }}
            animate={show ? { y: "0%", rotate: 0 } : undefined}
            transition={{ duration: 0.9, ease: EASE, delay: delay + i * 0.06 }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
