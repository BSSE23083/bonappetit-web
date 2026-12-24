"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Clock, Menu, Search, X, Home, Cake, Sparkles, Package, Palette, Store } from "lucide-react";
import clsx from "clsx";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { useBarColour, useDocked } from "@/lib/intro";
import { useStore } from "@/lib/store";
import { instagramProfileHref } from "@/lib/order-message";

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
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const rotate = useMotionValue(0);
  const opacity = useMotionValue(home ? 0 : 1);
  const placed = useRef(false);

  useEffect(() => {
    const target = () => {
      const r = slot.current?.getBoundingClientRect();
      if (docked || !r) return { x: 0, y: 0, s: 1 };
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const h = Math.min(92, Math.max(68, vh * 0.1));
      return { x: vw / 2 - (r.left + r.width / 2), y: vh * 0.045 + h / 2 - r.height / 2, s: h / r.height };
    };
    const running: { stop: () => void }[] = [];
    // The header can be mounted before it is shown (streaming), so wait until it has a size.
    const place = () => {
      if (!slot.current?.offsetHeight) return;
      const t = target();
      x.set(t.x);
      y.set(t.y);
      scale.set(t.s);
      if (!placed.current) {
        placed.current = true;
        running.push(animate(opacity, 1, { duration: 0.8 }));
      }
    };
    if (!placed.current || reduce) {
      place();
    } else {
      const t = target();
      const spring = { type: "spring" as const, stiffness: 110, damping: 17 };
      running.push(
        animate(x, t.x, spring),
        animate(y, t.y, spring),
        animate(scale, t.s, spring),
        animate(rotate, [0, -9, 5, -2, 0], { duration: 1, ease: "easeInOut" }),
        animate(opacity, 1, { duration: 0.3 }),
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
      running.forEach((a) => a.stop());
      if (placed.current) opacity.set(1);
      seen.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [docked, opacity, reduce, rotate, scale, x, y]);

  return (
    <Link ref={slot} href="/" aria-label="Bon Appétit home" className="relative shrink-0">
      <motion.div style={{ x, y, scale, rotate, opacity }}>
        <motion.div whileHover={{ rotate: -4, scale: 1.05 }} transition={{ type: "spring", stiffness: 300, damping: 12 }}>
          <Image src="/images/logo.png" alt="Bon Appétit" width={160} height={169} priority className="h-11 w-auto md:h-[52px]" />
        </motion.div>
      </motion.div>
    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
  const { settings } = useStore();
  const { scrollY } = useScroll();
  const { home, docked, end } = useDocked();
  useBarColour();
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
    initial: false as const,
    animate: { opacity: docked ? 1 : 0, y: docked ? 0 : -14 },
    transition: { duration: docked ? 0.5 : 0.2, delay: docked ? 0.25 + i * 0.06 : 0 },
  });
  const strip = (
    <p className="flex h-9 items-center justify-center gap-2 px-4 text-center text-[12px] font-medium text-forest-900">
      <Clock className="size-3.5 shrink-0" />
      <span className="truncate">
        {settings.takingOrders ? "Pickup only · order today, collect from tomorrow" : "We’re taking a short break · new orders reopen soon"}
        <span className="hidden sm:inline"> · Custom cakes need {settings.customNoticeDays} days’ notice</span>
      </span>
    </p>
  );

  return (
    <>
      {/* Scrolls away with the page. Folding it up instead would move everything below it. */}
      {!home && <div className="bg-rose-300">{strip}</div>}
      <motion.header
        className={clsx("z-40", home ? "pointer-events-none fixed inset-x-0 top-0" : "sticky top-0")}
        animate={{ y: hidden ? "-100%" : "0%" }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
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
          <motion.div
            aria-hidden
            className={clsx(
              "absolute inset-0 bg-forest-900 transition-shadow duration-300",
              scrolled && docked && "shadow-[0_10px_30px_-12px_rgb(23_59_53/0.55)]",
            )}
            initial={false}
            animate={{ y: docked ? "0%" : "-110%" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
          <div className="pointer-events-auto relative mx-auto flex h-16 max-w-[1200px] items-center justify-between px-3 md:h-[76px] md:px-6">
            <motion.button
              {...item(0)}
              inert={!docked}
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="grid size-11 place-items-center rounded-full text-cream-50 md:hidden"
            >
              <Menu className="size-6" />
            </motion.button>
            <DockingLogo home={home} docked={docked} />
            {(
              <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-7 md:flex lg:gap-9" aria-label="Main" inert={!docked}>
                {NAV.map((n, i) => {
                  const active = !n.href.includes("#") && pathname.startsWith(n.href);
                  return (
                    <motion.div key={n.href} {...item(i + 1)}>
                    <Link href={n.href} className="relative block py-2 text-[15px] font-semibold text-cream-50">
                      <span className="transition-opacity hover:opacity-80">{n.label}</span>
                      {active && (
                        <motion.span
                          layoutId="nav-underline"
                          className="absolute -bottom-0.5 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full bg-rose-300"
                        />
                      )}
                    </Link>
                    </motion.div>
                  );
                })}
              </nav>
            )}
            <motion.div {...item(5)} inert={!docked} className="flex items-center gap-2">
              <Link
                href="/cakes"
                aria-label="Search"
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
            </motion.div>
          </div>
        </div>
      </motion.header>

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
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
          >
            <div className="bg-forest-900 px-5 pb-5 pt-5">
              <div className="flex items-start justify-between">
                <Image src="/images/logo.png" alt="Bon Appétit" width={84} height={88} />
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
              {links.map((l, i) => {
                const active = l.href === "/" ? pathname === "/" : !l.href.includes("#") && pathname.startsWith(l.href);
                const Icon = l.icon;
                return (
                  <motion.div
                    key={l.label}
                    initial={{ opacity: 0, x: -24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.12 + i * 0.05, duration: 0.5 }}
                  >
                    <Link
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
                  </motion.div>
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

/** Mobile bottom tab bar. */
export function TabBar() {
  const pathname = usePathname();
  const { wa } = useStore();
  const { docked } = useDocked();
  const tabs = [
    { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
    { href: "/cakes", label: "Shop", icon: Cake, match: (p: string) => p.startsWith("/cakes") || p.startsWith("/brownies") },
    { href: "/custom", label: "Custom", icon: Sparkles, match: (p: string) => p.startsWith("/custom") },
    { href: "/#flavours", label: "Flavours", icon: Palette, match: () => false },
    { href: wa(), label: "Chat", icon: WhatsAppIcon, match: () => false, external: true },
  ];
  return (
    <motion.nav
      aria-label="Tabs"
      inert={!docked}
      initial={false}
      animate={{ y: docked ? "0%" : "110%" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-forest-800 bg-forest-900 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 md:hidden"
    >
      <ul className="flex">
        {tabs.map((t) => {
          const active = t.match(pathname);
          const Icon = t.icon;
          return (
            <li key={t.href} className="flex-1">
              <Link href={t.href} {...("external" in t ? { target: "_blank", rel: "noreferrer" } : {})} className="flex flex-col items-center gap-1 py-1">
                <span className="relative grid h-[30px] w-14 place-items-center">
                  {active && (
                    <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-rose-300" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
                  )}
                  <Icon className={clsx("relative size-[22px]", active ? "text-forest-900" : "text-forest-100")} />
                </span>
                <span className={clsx("text-[12px] font-medium", active ? "text-cream-50" : "text-forest-100")}>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </motion.nav>
  );
}
