"use client";

import clsx from "clsx";
import { useEffect, useRef, type CSSProperties } from "react";

/* Content that arrives as you scroll. Only a class and one shared observer: the movement itself is
   in globals.css (.reveal), so the browser runs it without any script. Phones show everything
   straight away: content that is still fading in while a finger flicks the page reads as lag. */

let observer: IntersectionObserver | undefined;
function watch(el: Element) {
  if (window.matchMedia("(max-width: 767px)").matches) {
    (el as HTMLElement).dataset.in = "";
    return;
  }
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        (e.target as HTMLElement).dataset.in = "";
        observer?.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  observer.observe(el);
  return () => observer?.unobserve(el);
}

function useReveal<T extends Element>(on = true) {
  const ref = useRef<T>(null);
  useEffect(() => (on && ref.current ? watch(ref.current) : undefined), [on]);
  return ref;
}

const vars = (v: Record<string, string>) => v as CSSProperties;

/** Fades and lifts content into view once. */
export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <div ref={useReveal<HTMLDivElement>()} className={clsx("reveal", className)} style={vars({ "--delay": `${delay}s` })}>
      {children}
    </div>
  );
}

/** Brings its <StaggerItem> children in one after another. */
export function Stagger({ children, className, gap = 0.08 }: { children: React.ReactNode; className?: string; gap?: number }) {
  return (
    <div ref={useReveal<HTMLDivElement>()} className={clsx("stagger", className)} style={vars({ "--gap": `${gap}s` })}>
      {children}
    </div>
  );
}

export function StaggerItem({ children, className, rotate = 0 }: { children: React.ReactNode; className?: string; rotate?: number }) {
  return (
    <div className={clsx("reveal", className)} style={vars({ "--rot": `${rotate}deg` })}>
      {children}
    </div>
  );
}

/** Splits a headline into words that slide up from behind a mask.
    `immediate` is for page titles: simply there from the first moment. */
export function SplitHeading({
  text,
  className,
  as: Tag = "h2",
  immediate = false,
}: {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3";
  immediate?: boolean;
}) {
  const ref = useReveal<HTMLHeadingElement>(!immediate);
  const words = text.split(" ");
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block -mb-[0.16em] overflow-hidden pb-[0.24em] align-bottom">
          <span className={clsx("inline-block", !immediate && "reveal-word")} style={immediate ? undefined : vars({ "--delay": `${i * 0.06}s` })}>
            {w}
            {i < words.length - 1 ? "\u00a0" : ""}
          </span>
        </span>
      ))}
    </Tag>
  );
}
