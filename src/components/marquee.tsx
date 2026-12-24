"use client";

import { useEffect, useRef } from "react";

/** Tilted ticker strip. Drifts in plain CSS, and only while it is on screen: an endless animation
    keeps a phone busy on every frame, also when nobody can see it. */
export function Marquee({ items }: { items: string[] }) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const seen = new IntersectionObserver((e) => el.toggleAttribute("data-on", e[e.length - 1].isIntersecting));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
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
        <div ref={strip} className="ticker flex w-max" aria-hidden>
          {row}
          {row}
          {row}
          {row}
        </div>
      </div>
    </div>
  );
}
