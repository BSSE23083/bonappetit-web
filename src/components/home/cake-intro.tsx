"use client";

import { animate, easeInOut, motion, transform, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";
import type { CakePlayer } from "@/lib/cake-player";
import { mountCake } from "@/lib/cake-stage";
import { useIntro } from "@/lib/intro";

/* Made by scripts/intro-frames.mjs. Only the box around the cake is animated;
   the rest of the scene is one still picture (see .intro-scene in globals.css). */
const FRAME = { w: 1120, h: 920 };
const TALL = "(max-aspect-ratio: 4/5)";

/* Where things happen, in screens scrolled. The opening is LENGTH screens long (h-[200vh] below).
   The first section starts rising from the bottom one screen before the end, while the cake still
   turns, and its heading is readable soon after: the screen is never empty. */
const LENGTH = 2;
const screens = (n: number) => n / LENGTH;
const TURN_END = screens(1.45);
const DOCK_AT = screens(0.82);
/** With the heading on screen, the cake goes out of focus: a fade to a softly, then a heavily
    blurred still (scripts/intro-soft.mjs). Blurring live is too much work for phones. */
const SOFT = [screens(1.27), screens(1.47)];
const BLUR = [screens(1.42), screens(1.64)];
/** …and dims, so the text and cards that pass over it are easy to read. */
const DIM = [screens(1.31), screens(1.67)];
const DIMMED = 0.28;
/** The "Scroll" hint is gone after this. */
const HINT_END = screens(0.16);
/** The camera moves in a little over the whole opening, gently at both ends. */
const zoomAt = transform([0, DIM[1]], [1, 1.05], { ease: easeInOut });

/**
 * Full-screen cake on a turntable that turns with the scroll, then blurs away.
 * `children` (the first section) has no background of its own: it scrolls up over
 * the pinned, blurred cake. Only once its cards are on screen does the backdrop
 * fade to forest green, and it is done before the section's bottom edge shows.
 */
export function CakeIntro({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const { setPassed, end, setEnd } = useIntro();
  const stage = useRef<HTMLDivElement>(null);
  const runway = useRef<HTMLDivElement>(null);
  const cake = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLDivElement>(null);
  const progress = useMotionValue(0);
  const blend = useMotionValue(0);
  const { scrollY } = useScroll();

  // Never quite 0: the browser then draws these stills early instead of in the middle of a scroll.
  const soft = useTransform(progress, SOFT, [0.002, 1]);
  const blur = useTransform(progress, BLUR, [0.002, 1]);
  // Whatever is fully covered is not drawn.
  const sharpVisibility = useTransform(progress, (p) => (p >= SOFT[1] ? "hidden" : "visible"));
  const softVisibility = useTransform(progress, (p) => (p >= BLUR[1] ? "hidden" : "visible"));
  const cakeOpacity = useTransform(progress, DIM, [1, DIMMED]);
  const scale = useTransform(progress, zoomAt);
  const hint = useTransform(progress, [0, HINT_END], [1, 0]);
  // Taken out altogether once gone: an endless animation costs every frame even while it is invisible.
  const hintDisplay = useTransform(progress, (p) => (p >= HINT_END ? "none" : "flex"));

  // Scroll → progress and nav bar
  useEffect(() => {
    // Sizes are read only when they change: reading them on every scroll step is slow.
    let len = 0;
    let vh = 0;
    let sectionH = 0;
    const sync = () => {
      const p = len ? Math.min(1, Math.max(0, scrollY.get() / len)) : 1;
      progress.set(p);
      const from = len - vh * 0.2;
      const to = Math.max(from + vh * 0.2, len + sectionH - vh);
      const t = Math.min(1, Math.max(0, (scrollY.get() - from) / (to - from)));
      blend.set(t * t * (3 - 2 * t));
      setPassed(p >= DOCK_AT);
    };
    const measure = () => {
      // The page may have just jumped to a place further down (/#flavours), before any scroll event.
      scrollY.set(window.scrollY);
      len = runway.current?.offsetHeight ?? 0;
      vh = stage.current?.offsetHeight ?? 0;
      sectionH = section.current?.offsetHeight ?? 0;
      // With reduced motion there is no runway: the opening is just one still screen.
      setEnd(len || vh);
      sync();
    };
    measure();
    const off = scrollY.on("change", sync);
    const sizes = new ResizeObserver(measure);
    for (const el of [runway.current, stage.current, section.current]) if (el) sizes.observe(el);
    return () => {
      off();
      sizes.disconnect();
      setPassed(false);
    };
  }, [blend, progress, reduce, scrollY, setEnd, setPassed]);

  // Frames
  useEffect(() => {
    if (reduce) return;
    const mq = window.matchMedia(TALL);
    let player: CakePlayer | undefined;
    const start = () => {
      player?.stop();
      const name = mq.matches ? "tall" : "wide";
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      if (cake.current) player = mountCake(cake.current, name, FRAME, !!conn?.saveData);
      seek();
    };
    // Not scale.get(): that one is only updated after this runs, so the cake would be a step behind.
    const seek = () => player?.seek(Math.min(1, progress.get() / TURN_END), zoomAt(progress.get()));

    start();
    const off = progress.on("change", seek);
    mq.addEventListener("change", start);
    return () => {
      off();
      mq.removeEventListener("change", start);
      player?.stop();
    };
  }, [progress, reduce]);

  const skip = () => {
    const run = animate(window.scrollY, end.current, {
      duration: 2.6,
      ease: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
      onUpdate: (y) => window.scrollTo(0, y),
    });
    // The visitor's own scrolling always wins.
    const own = new AbortController();
    const stop = () => {
      run.stop();
      own.abort();
    };
    for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(e, stop, { passive: true, signal: own.signal });
    run.then(() => own.abort());
  };

  return (
    <div className="relative">
      {/* Phones: fetched along with the page, so the cake can turn by the time a finger reaches it */}
      <link rel="preload" as="fetch" href="/intro/motion.json" media={TALL} crossOrigin="anonymous" />
      <link rel="preload" as="fetch" href="/intro/tall/turn-1.bin" media={TALL} crossOrigin="anonymous" />
      {/* The track is exactly as tall as the opening and its section, so the pinned stage can never cover what follows. */}
      <div className="absolute inset-0 motion-reduce:relative motion-reduce:inset-auto">
      <div ref={stage} className="intro-stage sticky top-0 h-[100lvh] overflow-hidden bg-[#060d0b] motion-reduce:relative">
        <div className="intro-scene">
          <picture>
            <source media={TALL} srcSet="/intro/tall/empty.webp" />
            <img src="/intro/wide/empty.webp" alt="" className="absolute inset-0 size-full" />
          </picture>
        </div>
        <motion.div
          className="absolute inset-0 will-change-[opacity]"
          style={reduce ? undefined : { opacity: cakeOpacity }}
        >
          <motion.div className="absolute inset-0" style={reduce ? undefined : { visibility: sharpVisibility }}>
            <motion.div className="absolute inset-0 will-change-transform" style={reduce ? undefined : { scale }}>
            <picture className="intro-scene">
              <source media={TALL} srcSet="/intro/tall/start.webp" />
              <img
                src="/intro/wide/bg.webp"
                alt="White pleated cake with dried flowers on a wooden turntable"
                fetchPriority="high"
                className="absolute inset-0 size-full"
              />
            </picture>
            </motion.div>
            {/* Not zoomed along: the players draw the zoom themselves (cake-player.ts) */}
            <div className="intro-scene">
              <div ref={cake} aria-hidden className="contents" />
            </div>
          </motion.div>
          {/* The zoom is all but done when these fade in, so they simply have its final size: less work in a flick */}
          <div className="absolute inset-0 scale-[1.047]">
            <Still file="soft" opacity={soft} visibility={softVisibility} />
            <Still file="blur" opacity={blur} />
          </div>
        </motion.div>
        <motion.div aria-hidden className="absolute inset-0 bg-forest-800 motion-reduce:hidden" style={{ opacity: blend }} />

        <motion.button
          type="button"
          onClick={skip}
          aria-label="Scroll to the shop"
          style={{ opacity: hint, display: hintDisplay }}
          className="absolute left-1/2 top-[calc(100svh-92px)] flex -translate-x-1/2 flex-col items-center gap-2.5 px-6 py-2 text-cream-100 motion-reduce:hidden"
        >
          <span className="text-[13px] font-medium tracking-[0.02em]">Scroll</span>
          <span aria-hidden className="intro-hint relative block h-9 w-px overflow-hidden bg-cream-100/25" />
        </motion.button>
      </div>
      </div>

      <h1 className="sr-only">Bon Appétit: home-baked cakes and brownies</h1>
      <div ref={runway} aria-hidden className="pointer-events-none h-[200vh] motion-reduce:h-0" />
      <div ref={section} className="relative motion-reduce:bg-forest-800">{children}</div>
    </div>
  );
}

function Still({ file, opacity, visibility }: { file: "soft" | "blur"; opacity: MotionValue<number>; visibility?: MotionValue<"hidden" | "visible"> }) {
  return (
    <motion.div aria-hidden className="intro-scene will-change-[opacity] motion-reduce:hidden" style={{ opacity, visibility }}>
      <picture>
        <source media={TALL} srcSet={`/intro/tall/${file}.webp`} />
        <img src={`/intro/wide/${file}.webp`} alt="" className="absolute inset-0 size-full" />
      </picture>
    </motion.div>
  );
}
