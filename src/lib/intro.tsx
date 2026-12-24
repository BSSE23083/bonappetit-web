"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type RefObject } from "react";

/**
 * Shared state of the home page's cake opening. While it plays, the nav bar,
 * tab bar and progress bar stay out of the way.
 */
type Intro = {
  setPassed: (v: boolean) => void;
  /** Scroll position (px) where the opening ends and the first section reaches the top. */
  end: RefObject<number>;
  setEnd: (px: number) => void;
  setInFlavours: (v: boolean) => void;
};

const Ctx = createContext<Intro | null>(null);
/** The cake has turned: the logo docks and the nav bar comes in. Reverses when scrolling back up.
    Kept apart, so the cake scene, which only sets it, isn't redrawn in the middle of a scroll. */
const PassedCtx = createContext(false);
/** The home page's flavours section is what the visitor is looking at: the tab bar marks it. */
const FlavoursCtx = createContext(false);
export const useInFlavours = () => useContext(FlavoursCtx);

export function IntroProvider({ children }: { children: React.ReactNode }) {
  const [passed, setPassed] = useState(false);
  const [inFlavours, setInFlavours] = useState(false);
  const end = useRef(0);
  const setEnd = useCallback((px: number) => {
    end.current = px;
  }, []);
  const value = useMemo(() => ({ setPassed, end, setEnd, setInFlavours }), [setEnd]);
  return (
    <Ctx.Provider value={value}>
      <PassedCtx.Provider value={passed}>
        <FlavoursCtx.Provider value={inFlavours}>{children}</FlavoursCtx.Provider>
      </PassedCtx.Provider>
    </Ctx.Provider>
  );
}

export function useIntro() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useIntro must be used inside <IntroProvider>");
  return ctx;
}

/** `docked` is true on every page except the home page while the opening plays. */
export function useDocked() {
  // Not usePathname(): on Vercel the home page is built as "/index", so the server would send the wrong header.
  const home = useSelectedLayoutSegment() === null;
  const { end } = useIntro();
  const passed = useContext(PassedCtx);
  return { home, docked: !home || passed, end };
}

/** Safari's own bars: near-black like the scene during the cake opening, forest green everywhere else. */
export function useBarColour() {
  const { home, docked } = useDocked();
  useEffect(() => {
    const colour = home && !docked ? "#080f0c" : "#173b35";
    document.documentElement.style.backgroundColor = colour;
    document.body.style.backgroundColor = colour;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", colour);
    return () => {
      document.documentElement.style.backgroundColor = "";
      document.body.style.backgroundColor = "";
    };
  }, [home, docked]);
}
