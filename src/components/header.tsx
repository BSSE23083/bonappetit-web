"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useSelectedLayoutSegments } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Clock, Menu, Search, X, Home, Cake, Sparkles, Package, Palette, Store } from "lucide-react";
import clsx from "clsx";
import { HomeLink } from "@/components/home-link";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { useBarColour, useDocked, useInFlavours, useIntro } from "@/lib/intro";
import { useStore } from "@/lib/store";
import { instagramProfileHref } from "@/lib/order-message";

const EASE = "cubic-bezier(.22,1,.36,1)";

const NAV = [
  { href: "/cakes", label: "Cakes" },
  { href: "/brownies", label: "Brownies" },
  { href: "/custom", label: "Custom cakes" },
  { href: "/#flavours", label: "Flavours" },
];

function WhatsAppButton({ compact = false }: { compact?: boolean }) {
  const { wa } = useStore();
  return (
    <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.94 }}>
      <a
        href={wa()}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
        className={clsx(
          "relative inline-flex h-11 items-center gap-2 rounded-full text-[14px] font-semibold transition-colors",
          compact ? "w-11 justify-center text-cream-50" : "bg-cream-50 px-4 text-forest-900 hover:bg-white",
        )}
      >
        <WhatsAppIcon className="size-[19px]" />
        {!compact && <span>Chat with us</span>}
      </a>
    </motion.div>
  );
}

/**
 * During the cake opening the logo sits large at the top centre. When the nav
 * bar comes in it swings into its normal place, like its hover movement.
 */
function DockingLogo({ home, docked }: { home: boolean; docked: boolean }) {
  const slot = useRef<HTMLAnchorElement>(null);
  const mover = useRef<HTMLDivElement>(null);
  const swinger = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const placed = useRef(false);
  // From then on the effect below decides; React must not set it again.
  const [firstOpacity] = useState(home ? 0 : 1);

  // Written as CSS transitions, which run on the graphics chip: the logo moves while the cake still turns.
  useEffect(() => {
    const el = mover.current;
    if (!el) return;
    const target = () => {
      if (docked) return "none";
      const r = slot.current!.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const h = Math.min(92, Math.max(68, vh * 0.1));
      return `translate(${vw / 2 - (r.left + r.width / 2)}px, ${vh * 0.045 + h / 2 - r.height / 2}px) scale(${h / r.height})`;
    };
    // The header can be mounted before it is shown (streaming), so wait until it has a size.
    const place = () => {
      if (!slot.current?.offsetHeight) return;
      el.style.transition = placed.current ? "none" : "opacity .8s";
      el.style.transform = target();
      el.style.opacity = "1";
      placed.current = true;
    };
    let swing: Animation | undefined;
    if (!placed.current || reduce) {
      place();
    } else {
      el.style.transition = "transform .75s cubic-bezier(.3,1.35,.5,1), opacity .3s";
      el.style.transform = target();
      el.style.opacity = "1";
      swing = swinger.current?.animate(
        { transform: ["rotate(0deg)", "rotate(-9deg)", "rotate(5deg)", "rotate(-2deg)", "rotate(0deg)"] },
        { duration: 1000, easing: "ease-in-out" },
      );
    }
    // Fires once when observed; skip that one so it doesn't cut the swing short.
    let first = placed.current;
    const seen = new ResizeObserver(() => {
      if (first) first = false;
      else place();
    });
    if (slot.current) seen.observe(slot.current);
    // Phones resize the window whenever the address bar slides away: only a new width matters.
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      place();
    };
    window.addEventListener("resize", onResize);
    return () => {
      swing?.cancel();
      seen.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [docked, reduce]);

  return (
    <HomeLink ref={slot} className="relative shrink-0">
      <div ref={mover} style={{ opacity: firstOpacity }} className="will-change-transform">
        <div ref={swinger}>
          <motion.div whileHover={{ rotate: -4, scale: 1.05 }} transition={{ type: "spring", stiffness: 300, damping: 12 }}>
            <Image src="/images/logo.png" alt="Bon Appétit" width={160} height={169} priority className="h-11 w-auto md:h-[52px]" />
          </motion.div>
        </div>
      </div>
    </HomeLink>
  );
}

export function Header() {
  const pathname = usePathname();
  const { settings } = useStore();
  const { scrollY } = useScroll();
  const { home, docked, end } = useDocked();
  const inFlavours = useInFlavours();
  useBarColour();
  // The bars are up on every other page. A link from there to a place further down the home page
  // must find them up as well, or they would drop away and come straight back.
  const { setPassed } = useIntro();
  useEffect(() => {
    if (!home) setPassed(true);
  }, [home, setPassed]);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  // Where the last clear change of direction happened: a shaky finger must not flip the bar in and out.
  const turn = useRef(0);
  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolled(y > 40);
    if (y < (home ? end.current + 420 : 240) || open) {
      turn.current = y;
      setHidden(false);
    } else if (Math.abs(y - turn.current) > 12) {
      setHidden(y > turn.current);
      turn.current = y;
    }
  });

  // Nav items drop in one after another as the bar arrives.
  const item = (i: number) => ({
    style: {
      opacity: docked ? 1 : 0,
      transform: docked ? "none" : "translateY(-14px)",
      transition: docked ? `opacity .5s ${EASE} ${0.25 + i * 0.06}s, transform .5s ${EASE} ${0.25 + i * 0.06}s` : `opacity .2s ${EASE}, transform .2s ${EASE}`,
    },
  });
  const strip = (
    <p className="flex h-9 items-center justify-center gap-2 px-4 text-center text-[12px] font-medium text-forest-900">
      <Clock className="size-3.5 shrink-0" />
      <span className="truncate">
        {settings.takingOrders ? (
          <>
            Pickup only<span className="hidden min-[380px]:inline"> · order today</span> · collect from tomorrow
          </>
        ) : (
          "Taking a short break · orders reopen soon"
        )}
        <span className="hidden sm:inline"> · Custom cakes need {settings.customNoticeDays} days’ notice</span>
      </span>
    </p>
  );

  return (
    <>
      {/* Scrolls away with the page. Folding it up instead would move everything below it. */}
      {!home && <div className="bg-rose-300">{strip}</div>}
      <header
        className={clsx(
          "z-40 transition-transform duration-450 ease-out-soft",
          home ? "pointer-events-none fixed inset-x-0 top-0" : "sticky top-0",
          hidden && "-translate-y-full",
        )}
      >
        <AnimatePresence initial={false}>
          {home && docked && !hidden && !settings.takingOrders && (
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: "auto" }}
              exit={{ height: 0 }}
              className="overflow-hidden bg-rose-300"
            >
              {strip}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="relative">
          <div
            aria-hidden
            className={clsx(
              "absolute inset-0 bg-forest-900 transition-[box-shadow,translate] duration-600 ease-out-soft",
              scrolled && docked && "shadow-[0_10px_30px_-12px_rgb(23_59_53/0.55)]",
              !docked && "-translate-y-[110%]",
            )}
          />
          <div className="pointer-events-auto relative mx-auto flex h-16 max-w-[1200px] items-center justify-between px-3 md:h-[76px] md:px-6">
            <button
              {...item(0)}
              inert={!docked}
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="grid size-11 place-items-center rounded-full text-cream-50 md:hidden"
            >
              <Menu className="size-6" />
            </button>
            <DockingLogo home={home} docked={docked} />
            {(
              <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-7 md:flex lg:gap-9" aria-label="Main" inert={!docked}>
                {NAV.map((n, i) => {
                  const active = n.href.includes("#") ? inFlavours : pathname.startsWith(n.href);
                  return (
                    <div key={n.href} {...item(i + 1)}>
                    <Link href={n.href} className="relative block py-2 text-[15px] font-semibold text-cream-50">
                      <span className="transition-opacity hover:opacity-80">{n.label}</span>
                      <span
                        className={clsx(
                          "absolute -bottom-0.5 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full bg-rose-300 transition-[scale] duration-300 ease-out-soft",
                          active ? "scale-x-100" : "scale-x-0",
                        )}
                      />
                    </Link>
                    </div>
                  );
                })}
              </nav>
            )}
            <div {...item(5)} inert={!docked} className="flex items-center gap-2">
              <Link
                href="/cakes#search"
                onClick={() => document.getElementById("shop-search")?.focus()}
                aria-label="Search cakes"
                className="hidden size-11 place-items-center rounded-full border border-forest-600 text-cream-50 transition-colors hover:bg-forest-800 lg:grid"
              >
                <Search className="size-[19px]" />
              </Link>
              <div className="md:hidden">
                <WhatsAppButton compact />
              </div>
              <div className="hidden md:block">
                <WhatsAppButton />
              </div>
            </div>
          </div>
        </div>
      </header>

      <MobileMenu open={open} onClose={() => setOpen(false)} pathname={pathname} />
    </>
  );
}

function MobileMenu({ open, onClose, pathname }: { open: boolean; onClose: () => void; pathname: string }) {
  const { settings, wa } = useStore();
  const links = [
    { href: "/", label: "Home", icon: Home },
    { href: "/cakes", label: "Cakes", icon: Cake },
    { href: "/brownies", label: "Brownies", icon: Package },
    { href: "/custom", label: "Custom cakes", icon: Sparkles },
    { href: "/#flavours", label: "Our flavours", icon: Palette },
    { href: "/contact", label: "Pickup & contact", icon: Store },
  ];
  const ig = instagramProfileHref(settings.instagram);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <motion.button
            aria-label="Close menu"
            className="absolute inset-0 bg-ink/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="absolute inset-y-0 left-0 flex w-[82%] max-w-[330px] flex-col bg-cream-50"
            // Whole transforms and no spring: the browser can run these off the main thread
            initial={{ transform: "translateX(-100%)" }}
            animate={{ transform: "translateX(0%)" }}
            exit={{ transform: "translateX(-100%)" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="bg-forest-900 px-5 pb-5 pt-5">
              <div className="flex items-start justify-between">
                <HomeLink onClick={onClose}>
                  <Image src="/images/logo.png" alt="Bon Appétit" width={84} height={88} />
                </HomeLink>
                <motion.button
                  whileTap={{ scale: 0.9, rotate: 90 }}
                  onClick={onClose}
                  aria-label="Close menu"
                  className="grid size-11 place-items-center rounded-full bg-forest-800 text-cream-50"
                >
                  <X className="size-5" />
                </motion.button>
              </div>
              <span className="sticker mt-4 inline-flex items-center gap-1.5 rounded-full bg-rose-300 px-3 py-1.5 text-forest-900">
                <Clock className="size-3.5" /> Ready for pickup from tomorrow
              </span>
            </div>
            <Scallop />
            <nav className="flex flex-col gap-0.5 px-3 pt-2">
              {links.map((l) => {
                const active = l.href === "/" ? pathname === "/" : !l.href.includes("#") && pathname.startsWith(l.href);
                const Icon = l.icon;
                return (
                    <Link
                      key={l.label}
                      href={l.href}
                      onClick={onClose}
                      className={clsx(
                        "flex h-12 items-center gap-3.5 rounded-xl px-3 text-[16px] font-semibold",
                        active ? "bg-forest-50 text-forest-800" : "text-ink",
                      )}
                    >
                      <Icon className="size-[22px]" />
                      {l.label}
                    </Link>
                );
              })}
            </nav>
            <div className="mx-6 my-3 h-px bg-line" />
            <div className="flex flex-col px-6 text-[15px] text-ink-2">
              <a href={wa()} target="_blank" rel="noreferrer" className="flex h-11 items-center gap-2">
                <WhatsAppIcon className="size-4" /> Order on WhatsApp
              </a>
              {ig && (
                <a href={ig} target="_blank" rel="noreferrer" className="flex h-11 items-center gap-2">
                  <InstagramIcon className="size-4" /> @{settings.instagram.replace(/^@/, "")}
                </a>
              )}
            </div>
            <div className="mt-auto px-6 pb-8">
              <p className="sticker text-ink-3">Order hours</p>
              <p className="mt-1 font-semibold">{settings.hours}</p>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function Scallop() {
  let d = "M0 0H320V6";
  for (let x = 320; x > 0; x -= 20) d += ` Q${x - 10} 20 ${x - 20} 6`;
  d += "Z";
  return (
    <svg viewBox="0 0 320 20" preserveAspectRatio="none" className="-mt-px h-[18px] w-full" aria-hidden>
      <path d={d} fill="#173b35" />
    </svg>
  );
}

const FLAVOURS_TAB = 3;

/** Mobile bottom tab bar. */
export function TabBar() {
  const pathname = usePathname();
  const { wa } = useStore();
  const { docked, home } = useDocked();
  const inFlavours = useInFlavours();
  // On a cake's own page the order bar takes this place: two bars would cover a fifth of a phone screen.
  const ordering = useSelectedLayoutSegments().length > 1;
  const tabs = [
    { href: "/", label: "Home", icon: Home },
    { href: "/cakes", label: "Shop", icon: Cake },
    { href: "/custom", label: "Custom", icon: Sparkles },
    { href: "/#flavours", label: "Flavours", icon: Palette },
    { href: wa(), label: "Chat", icon: WhatsAppIcon, external: true },
  ];
  const current = home ? (inFlavours ? FLAVOURS_TAB : 0) : /^\/(cakes|brownies)/.test(pathname) ? 1 : pathname.startsWith("/custom") ? 2 : -1;

  // The chip answers the tap at once instead of waiting for the page to load.
  const [tapped, setTapped] = useState<number | null>(null);
  if (tapped === current) setTapped(null);
  useEffect(() => {
    if (tapped === null) return;
    const giveUp = setTimeout(() => setTapped(null), 5000);
    return () => clearTimeout(giveUp);
  }, [tapped]);
  const active = tapped ?? current;
  // On a page without a tab the chip fades out where it was.
  const [spot, setSpot] = useState(Math.max(0, active));
  if (active >= 0 && active !== spot) setSpot(active);

  const tap = (e: React.MouseEvent, i: number) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    setTapped(i);
    // Already on the home page: only the place on it changes.
    if (home && (i === 0 || i === FLAVOURS_TAB)) {
      e.preventDefault();
      if (i === 0) window.scrollTo(0, 0);
      else document.getElementById("flavours")?.scrollIntoView();
    }
  };

  return (
    <nav
      aria-label="Tabs"
      inert={!docked || ordering}
      className={clsx(
        (!docked || ordering) && "translate-y-[110%]",
        "transition-transform duration-400 ease-out-soft fixed inset-x-0 bottom-0 z-40 border-t border-forest-800 bg-forest-900 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 md:hidden",
      )}
    >
      <ul className="relative flex">
        {/* One chip that slides along the bar */}
        <li
          aria-hidden
          className={clsx("absolute left-0 top-1 flex h-[30px] w-1/5 justify-center transition-[transform,opacity] duration-300 ease-out-soft", active < 0 && "opacity-0")}
          style={{ transform: `translateX(${spot * 100}%)` }}
        >
          <span className="h-full w-14 rounded-full bg-rose-300" />
        </li>
        {tabs.map((t, i) => {
          const on = i === active;
          const Icon = t.icon;
          return (
            <li key={t.label} className="relative flex-1">
              <Link
                href={t.href}
                {...(t.external ? { target: "_blank", rel: "noreferrer" } : { onClick: (e: React.MouseEvent) => tap(e, i) })}
                aria-current={on ? "page" : undefined}
                className="flex flex-col items-center gap-1 py-1"
              >
                <span className="grid h-[30px] w-14 place-items-center">
                  <Icon className={clsx("size-[22px] transition-colors duration-200", on ? "text-forest-900" : "text-forest-100")} />
                </span>
                <span className={clsx("text-[12px] font-medium transition-colors duration-200", on ? "text-cream-50" : "text-forest-100")}>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
