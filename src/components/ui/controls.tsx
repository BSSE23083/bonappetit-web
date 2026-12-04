"use client";

import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus } from "lucide-react";
import clsx from "clsx";

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 99,
  label = "Quantity",
  size = "md",
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  label?: string;
  size?: "sm" | "md";
}) {
  const btn = size === "sm" ? "size-8" : "size-9";
  return (
    <div role="group" aria-label={label} className="inline-flex h-11 items-center gap-1 rounded-full border border-line bg-white px-1">
      <motion.button
        type="button"
        whileTap={{ scale: 0.85 }}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Decrease"
        className={clsx(btn, "grid place-items-center rounded-full bg-cream-100 text-forest-800 transition-opacity disabled:opacity-35")}
      >
        <Minus className="size-4" />
      </motion.button>
      <span className="relative grid w-8 place-items-center overflow-hidden text-[16px] font-semibold" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
      <motion.button
        type="button"
        whileTap={{ scale: 0.85 }}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Increase"
        className={clsx(btn, "grid place-items-center rounded-full bg-cream-100 text-forest-800 transition-opacity disabled:opacity-35")}
      >
        <Plus className="size-4" />
      </motion.button>
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx(
        "flex h-7 w-12 shrink-0 items-center rounded-full p-[3px] transition-colors duration-300",
        checked ? "justify-end bg-forest-800" : "justify-start bg-line-strong",
      )}
    >
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className="size-[22px] rounded-full bg-white shadow" />
    </button>
  );
}

/** Animated number/price that slides when it changes. */
export function AnimatedText({ value, className }: { value: string; className?: string }) {
  return (
    <span className={clsx("relative inline-flex overflow-hidden whitespace-nowrap", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Pill chip with a sliding selected background (pass a shared layoutId per group). */
export function Chip({
  selected,
  onClick,
  children,
  group,
  disabled,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  group: string;
  disabled?: boolean;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={clsx(
        "relative inline-flex h-10 items-center rounded-full px-[18px] text-[14px] font-semibold transition-colors disabled:opacity-40",
        selected ? "text-cream-50" : "border border-line bg-white text-ink hover:border-line-strong",
      )}
    >
      {selected && <motion.span layoutId={`chip-${group}`} className="absolute inset-0 rounded-full bg-forest-800" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
      <span className="relative">{children}</span>
    </motion.button>
  );
}
