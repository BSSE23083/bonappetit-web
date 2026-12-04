"use client";

import Link from "next/link";
import { motion, useMotionValue, useSpring } from "motion/react";
import { ArrowRight } from "lucide-react";
import clsx from "clsx";
import { useRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "cream" | "outline-cream";
type Size = "md" | "lg";

const base =
  "group relative inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "btn-shine bg-forest-800 text-cream-50 hover:bg-forest-900 shadow-[0_6px_20px_-8px_rgb(23_59_53/0.6)]",
  secondary: "border-[1.5px] border-forest-800 text-forest-800 hover:bg-forest-800 hover:text-cream-50",
  ghost: "text-forest-800 hover:bg-forest-50",
  cream: "btn-shine bg-cream-50 text-forest-900 hover:bg-white",
  "outline-cream": "border-[1.5px] border-cream-100 text-cream-50 hover:bg-cream-50 hover:text-forest-900",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-5 text-[14px]",
  lg: "h-[52px] px-7 text-[16px]",
};

type Common = {
  variant?: Variant;
  size?: Size;
  arrow?: boolean;
  magnetic?: boolean;
  className?: string;
  children: React.ReactNode;
};

const MotionLink = motion.create(Link);

/** Button with press/hover physics, optional magnetic pull and arrow nudge. */
export function Button(
  props: Common &
    (
      | { href: string; onClick?: never; type?: never; disabled?: never }
      | { href?: undefined; onClick?: () => void; type?: "button" | "submit"; disabled?: boolean }
    ),
) {
  const { variant = "primary", size = "lg", arrow, magnetic, className, children } = props;
  const ref = useRef<HTMLElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 220, damping: 16, mass: 0.4 });
  const y = useSpring(my, { stiffness: 220, damping: 16, mass: 0.4 });

  const onMove = (e: React.PointerEvent) => {
    if (!magnetic || !ref.current || e.pointerType !== "mouse") return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - (r.left + r.width / 2)) * 0.25);
    my.set((e.clientY - (r.top + r.height / 2)) * 0.35);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const cls = clsx(base, variants[variant], sizes[size], className);
  const inner = (
    <>
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      {arrow && (
        <ArrowRight
          aria-hidden
          className="relative z-10 size-[18px] transition-transform duration-300 ease-out group-hover:translate-x-1"
        />
      )}
    </>
  );
  const motionProps = {
    style: { x, y },
    whileHover: { scale: 1.03 },
    whileTap: { scale: 0.95 },
    transition: { type: "spring" as const, stiffness: 400, damping: 22 },
    onPointerMove: onMove,
    onPointerLeave: onLeave,
  };

  if (props.href !== undefined) {
    return (
      <MotionLink ref={ref as React.Ref<HTMLAnchorElement>} href={props.href} className={cls} {...motionProps}>
        {inner}
      </MotionLink>
    );
  }
  return (
    <motion.button
      ref={ref as React.Ref<HTMLButtonElement>}
      type={props.type ?? "button"}
      onClick={props.onClick}
      disabled={props.disabled}
      className={cls}
      {...motionProps}
    >
      {inner}
    </motion.button>
  );
}

/** Small pill label, e.g. "Home-baked · made to order". */
export function Sticker({
  children,
  className,
  tone = "cream",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "cream" | "green" | "rose" | "berry";
}) {
  const tones = {
    cream: "bg-cream-50 text-forest-900",
    green: "bg-forest-900 text-cream-50",
    rose: "bg-rose-100 text-berry-600",
    berry: "bg-berry-600 text-cream-50",
  };
  return <span className={clsx("sticker inline-flex items-center gap-1.5 rounded-full px-3.5 py-2", tones[tone], className)}>{children}</span>;
}
