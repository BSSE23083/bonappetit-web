"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

/** The logo's link. On the home page it glides up to the start, like tapping the clock on an iPhone. */
export function HomeLink({ onClick, ...rest }: Omit<ComponentProps<typeof Link>, "href">) {
  return (
    <Link
      href="/"
      aria-label="Bon Appétit home"
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (window.location.pathname !== "/" || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        // The address may still say "#flavours"
        if (window.location.hash) window.history.replaceState(null, "", "/");
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: still ? "instant" : "smooth" });
      }}
    />
  );
}
