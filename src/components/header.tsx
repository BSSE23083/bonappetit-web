"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";
import { Clock, Menu, Search, ShoppingBag, User, X, Home, Cake, Sparkles, Package, Truck, MessageCircle } from "lucide-react";
import clsx from "clsx";
import { useCart } from "@/lib/cart";
import { useHydrated } from "@/lib/client-store";
import { useStore } from "@/lib/store";

const NAV = [
  { href: "/cakes", label: "Cakes" },
  { href: "/brownies", label: "Brownies" },
  { href: "/custom", label: "Custom cakes" },
  { href: "/account", label: "Track order" },
];

function CartButton({ compact = false }: { compact?: boolean }) {
  const { count: liveCount } = useCart();
  const ready = useHydrated();
  const count = ready ? liveCount : 0;
  return (
    <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.94 }}>
      <Link
        href="/cart"
        aria-label={`Cart, ${count} items`}
        className={clsx(
          "relative inline-flex h-11 items-center gap-2 rounded-full font-semibold text-[14px] transition-colors",
          compact ? "w-11 justify-center text-cream-50" : "bg-cream-50 px-4 text-forest-900 hover:bg-white",
        )}
      >
        <ShoppingBag className="size-[19px]" />
        {!compact && <span>Cart</span>}
        <AnimatePresence>
          {ready && count > 0 && (
            <motion.span
              key={count}
              initial={{ scale: 1.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className={clsx(
                "grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold leading-5",
                compact ? "absolute -right-0.5 top-0.5 bg-berry-600 text-cream-50" : "bg-forest-800 text-cream-50",
              )}
            >
              {count}
            </motion.span>
          )}
        </AnimatePresence>
      </Link>
    </motion.div>
  );
}

export function Header() {
  const pathname = usePathname();
  const { settings, cutoff } = useStore();
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 40);
    setHidden(y > 240 && y > prev && !open);
  });

  const checkout = pathname.startsWith("/checkout");

  return (
    <>
      <motion.header
        className="sticky top-0 z-40"
        animate={{ y: hidden ? "-100%" : "0%" }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <AnimatePresence initial={false}>
          {!scrolled && !checkout && (
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: "auto" }}
              exit={{ height: 0 }}
              className="overflow-hidden bg-rose-300"
            >
              <p className="flex h-9 items-center justify-center gap-2 px-4 text-center text-[12px] font-medium text-forest-900">
                <Clock className="size-3.5 shrink-0" />
                <span className="truncate">
                  {settings.takingOrders ? `Order by ${cutoff} for next-day delivery` : "We’re taking a short break · new orders reopen soon"}
                  <span className="hidden sm:inline"> · Custom cakes need {settings.customNoticeDays} days’ notice</span>
                </span>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
        <div
          className={clsx(
            "bg-forest-900 transition-shadow duration-300",
            scrolled && "shadow-[0_10px_30px_-12px_rgb(23_59_53/0.55)]",
          )}
        >
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-3 md:h-[76px] md:px-6">
            <button
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="grid size-11 place-items-center rounded-full text-cream-50 md:hidden"
            >
              <Menu className="size-6" />
            </button>
            <Link href="/" aria-label="Bon Appétit home" className="shrink-0">
              <motion.div whileHover={{ rotate: -4, scale: 1.05 }} transition={{ type: "spring", stiffness: 300, damping: 12 }}>
                <Image src="/images/logo.png" alt="Bon Appétit" width={52} height={55} priority className="h-11 w-auto md:h-[52px]" />
              </motion.div>
            </Link>
            {!checkout && (
              <nav className="hidden items-center gap-9 md:flex" aria-label="Main">
                {NAV.map((n) => {
                  const active = pathname.startsWith(n.href);
                  return (
                    <Link key={n.href} href={n.href} className="relative py-2 text-[15px] font-semibold text-cream-50">
                      <span className="transition-opacity hover:opacity-80">{n.label}</span>
                      {active && (
                        <motion.span
                          layoutId="nav-underline"
                          className="absolute -bottom-0.5 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full bg-rose-300"
                        />
                      )}
                    </Link>
                  );
                })}
              </nav>
            )}
            <div className="flex items-center gap-2">
              {!checkout && (
                <>
                  <Link
                    href="/cakes"
                    aria-label="Search"
                    className="hidden size-11 place-items-center rounded-full border border-forest-600 text-cream-50 transition-colors hover:bg-forest-800 md:grid"
                  >
                    <Search className="size-[19px]" />
                  </Link>
                  <Link
                    href="/account"
                    aria-label="Account"
                    className="hidden size-11 place-items-center rounded-full border border-forest-600 text-cream-50 transition-colors hover:bg-forest-800 md:grid"
                  >
                    <User className="size-[19px]" />
                  </Link>
                </>
              )}
              <div className="md:hidden">
                <CartButton compact />
              </div>
              <div className="hidden md:block">
                <CartButton />
              </div>
            </div>
          </div>
        </div>
      </motion.header>

      <MobileMenu open={open} onClose={() => setOpen(false)} pathname={pathname} />
    </>
  );
}

function MobileMenu({ open, onClose, pathname }: { open: boolean; onClose: () => void; pathname: string }) {
  const { settings, cutoff, wa } = useStore();
  const links = [
    { href: "/", label: "Home", icon: Home },
    { href: "/cakes", label: "Cakes", icon: Cake },
    { href: "/brownies", label: "Brownies", icon: Package },
    { href: "/custom", label: "Custom cakes", icon: Sparkles },
    { href: "/account", label: "Track an order", icon: Truck },
    { href: "/account", label: "My account", icon: User },
  ];
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" data-lenis-prevent>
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
                <Clock className="size-3.5" /> Order by {cutoff} for tomorrow
              </span>
            </div>
            <Scallop />
            <nav className="flex flex-col gap-0.5 px-3 pt-2">
              {links.map((l, i) => {
                const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href) && i !== 5;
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
              <a href={wa()} className="flex h-11 items-center gap-2">
                <MessageCircle className="size-4" /> Contact on WhatsApp
              </a>
              <Link href="/contact" onClick={onClose} className="flex h-11 items-center">Delivery, pickup & contact</Link>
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
  const { count } = useCart();
  const ready = useHydrated();
  if (pathname.startsWith("/checkout")) return null;
  const tabs = [
    { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
    { href: "/cakes", label: "Shop", icon: Cake, match: (p: string) => p.startsWith("/cakes") || p.startsWith("/brownies") },
    { href: "/custom", label: "Custom", icon: Sparkles, match: (p: string) => p.startsWith("/custom") },
    { href: "/cart", label: "Cart", icon: ShoppingBag, match: (p: string) => p.startsWith("/cart") },
    { href: "/account", label: "Account", icon: User, match: (p: string) => p.startsWith("/account") || p.startsWith("/order") },
  ];
  return (
    <nav
      aria-label="Tabs"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 backdrop-blur md:hidden"
    >
      <ul className="flex">
        {tabs.map((t) => {
          const active = t.match(pathname);
          const Icon = t.icon;
          return (
            <li key={t.href} className="flex-1">
              <Link href={t.href} className="flex flex-col items-center gap-1 py-1">
                <span className="relative grid h-[30px] w-14 place-items-center">
                  {active && (
                    <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-forest-100" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
                  )}
                  <Icon className={clsx("relative size-[22px]", active ? "text-forest-800" : "text-ink-2")} />
                  {t.label === "Cart" && ready && count > 0 && (
                    <span className="absolute right-2 top-0 grid min-w-4 place-items-center rounded-full bg-berry-600 px-1 text-[10px] font-bold leading-4 text-cream-50">
                      {count}
                    </span>
                  )}
                </span>
                <span className={clsx("text-[12px] font-medium", active ? "text-forest-800" : "text-ink-2")}>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
