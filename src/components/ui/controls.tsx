"use client";

import { Minus, Plus } from "lucide-react";
import clsx from "clsx";

/* Everything here moves with CSS transitions of transform and opacity only. Those run on the phone's
   graphics chip, so they stay smooth while the page is busy. */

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
  const btn = clsx(
    size === "sm" ? "size-8" : "size-9",
    "press relative grid place-items-center rounded-full bg-cream-100 text-forest-800 after:absolute after:-inset-1 disabled:opacity-35",
  );
  return (
    <div role="group" aria-label={label} className="inline-flex h-11 items-center gap-1 rounded-full border border-line bg-white px-1">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Decrease" className={btn}>
        <Minus className="size-4" />
      </button>
      <span className="grid w-8 place-items-center text-[16px] font-semibold" aria-live="polite">
        <span key={value} className="swap">{value}</span>
      </span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Increase" className={btn}>
        <Plus className="size-4" />
      </button>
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
      className={clsx("flex h-7 w-12 shrink-0 items-center rounded-full p-[3px] transition-colors duration-200", checked ? "bg-forest-800" : "bg-line-strong")}
    >
      <SwitchKnob on={checked} />
    </button>
  );
}

export function SwitchKnob({ on }: { on: boolean }) {
  return <span className={clsx("size-[22px] rounded-full bg-white shadow transition-transform duration-200 ease-out-soft", on && "translate-x-5")} />;
}

/** A number or price that fades in softly when it changes. */
export function AnimatedText({ value, className }: { value: string; className?: string }) {
  return (
    <span className={clsx("inline-flex whitespace-nowrap", className)}>
      <span key={value} className="swap">{value}</span>
    </span>
  );
}

/** The green outline of a chosen card. It fades in where it is, rather than travelling from the last choice. */
export function Chosen({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={clsx("absolute -inset-px rounded-[16px] border-2 border-forest-800 bg-forest-50 transition-opacity duration-150", on ? "opacity-100" : "opacity-0")}
    />
  );
}

/** Pill chip. */
export function Chip({ selected, onClick, children, disabled }: { selected: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={clsx(
        "press inline-flex h-10 items-center rounded-full border px-[18px] text-[14px] font-semibold disabled:opacity-40",
        selected ? "border-forest-800 bg-forest-800 text-cream-50" : "border-line bg-white text-ink hover:border-line-strong",
      )}
    >
      {children}
    </button>
  );
}
