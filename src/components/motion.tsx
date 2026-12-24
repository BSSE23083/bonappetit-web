"use client";

import { motion, useInView, type Variants } from "motion/react";
import clsx from "clsx";
import { useRef } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/* Movement is written as whole `transform` strings (not x / y / rotate), so the browser
   runs it off the main thread and it can't disturb scrolling. The distances are short:
   content that travels far while the page moves looks like jitter. */

/** Fades and lifts content into view once. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 14,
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
      className={clsx("reveal", className)}
      initial={{ opacity: 0, transform: `translateY(${y}px)` }}
      whileInView={{ opacity: 1, transform: "translateY(0px)" }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.6, ease: EASE, delay }}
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
  hidden: { opacity: 0, transform: "translateY(16px) rotate(0deg)" },
  show: (rot: number = 0) => ({
    opacity: 1,
    transform: `translateY(0px) rotate(${rot}deg)`,
    transition: { duration: 0.6, ease: EASE },
  }),
};

/** Staggers its <StaggerItem> children as they scroll into view. */
export function Stagger({
  children,
  className,
  gap = 0.08,
  amount = 0.05,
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
    <motion.div className={clsx("reveal", className)} variants={item} custom={rotate}>
      {children}
    </motion.div>
  );
}

/** Splits a headline into words that slide up from behind a mask.
    `immediate` is for page titles: there from the first moment, before any script has loaded. */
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
            className="reveal inline-block"
            initial={immediate ? false : { transform: "translateY(135%) rotate(4deg)" }}
            animate={show ? { transform: "translateY(0%) rotate(0deg)" } : undefined}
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
