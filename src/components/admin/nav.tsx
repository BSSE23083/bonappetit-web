"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { CalendarDays, Cake, ExternalLink, LayoutDashboard, ListOrdered, LogOut, Menu, Palette, Settings, Sparkles, X } from "lucide-react";
import { useState } from "react";
import clsx from "clsx";
import { logout } from "@/app/admin/actions";

const ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ListOrdered },
  { href: "/admin/requests", label: "Custom requests", icon: Sparkles },
  { href: "/admin/products", label: "Products", icon: Cake },
  { href: "/admin/flavours", label: "Flavours", icon: Palette },
  { href: "/admin/availability", label: "Availability", icon: CalendarDays },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

const isActive = (pathname: string, href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));

export function AdminNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const list = (onNav?: () => void) => (
    <nav className="flex flex-col gap-1">
      {ITEMS.map((it) => {
        const on = isActive(pathname, it.href, it.exact);
        return (
          <Link key={it.href} href={it.href} onClick={onNav} className={clsx("relative flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold", on ? "text-cream-50" : "text-forest-100 hover:text-cream-50")}>
            {on && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl bg-forest-800" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <it.icon className="relative size-5" />
            <span className="relative">{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="mt-auto flex flex-col gap-1 border-t border-forest-800 pt-3">
      <Link href="/" target="_blank" className="flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-semibold text-forest-100 hover:text-cream-50">
        <ExternalLink className="size-4" /> View shop
      </Link>
      <form action={logout}>
        <button className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[14px] font-semibold text-forest-100 hover:text-cream-50">
          <LogOut className="size-4" /> Sign out
        </button>
      </form>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col bg-forest-900 px-3 py-6 lg:flex">
        <Link href="/admin" className="mb-6 flex items-center gap-3 px-2">
          <Image src="/images/logo.png" alt="Bon Appétit" width={44} height={46} />
          <span>
            <span className="block text-[15px] font-bold text-cream-50">Baker panel</span>
            <span className="block text-[12px] text-forest-100">Bon Appétit</span>
          </span>
        </Link>
        {list()}
        {footer}
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between bg-forest-900 px-3 lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid size-10 place-items-center rounded-full text-cream-50">
          <Menu className="size-5" />
        </button>
        <Link href="/admin" className="flex items-center gap-2">
          <Image src="/images/logo.png" alt="Bon Appétit" width={32} height={34} />
          <span className="text-[14px] font-bold text-cream-50">Baker panel</span>
        </Link>
        <span className="size-10" />
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 320, damping: 34 }} className="absolute inset-y-0 left-0 flex w-[270px] flex-col bg-forest-900 px-3 py-5">
            <div className="mb-5 flex items-center justify-between px-2">
              <Image src="/images/logo.png" alt="Bon Appétit" width={44} height={46} />
              <button onClick={() => setOpen(false)} aria-label="Close" className="grid size-10 place-items-center rounded-full bg-forest-800 text-cream-50">
                <X className="size-5" />
              </button>
            </div>
            {list(() => setOpen(false))}
            {footer}
          </motion.aside>
        </div>
      )}
    </>
  );
}
