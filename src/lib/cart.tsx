"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createLocalStore, useHydrated } from "./client-store";
import { useStore } from "./store";
import { deliveryFor } from "./pricing";

export type CartLine = {
  key: string; // unique per product + options
  slug: string;
  category: "cakes" | "brownies";
  name: string;
  image: { src: string; position?: string; zoom?: number };
  sizeId: string;
  sizeLabel: string;
  flavourId?: string;
  mix?: Record<string, number>;
  flavour?: string; // display text
  eggless?: boolean;
  message?: string;
  unitPrice: number;
  qty: number;
};

type Toast = { id: number; text: string } | null;

type CartCtx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  delivery: number;
  total: number;
  add: (line: Omit<CartLine, "key" | "qty">, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  toast: Toast;
  ready: boolean;
};

const Ctx = createContext<CartCtx | null>(null);
const EMPTY: CartLine[] = [];
const cartStore = createLocalStore<CartLine[]>("ba-cart-v2", EMPTY);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const lines = cartStore.useValue();
  const ready = useHydrated();
  const { settings } = useStore();
  const [toast, setToast] = useState<Toast>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const add = useCallback<CartCtx["add"]>((line, qty = 1) => {
    const key = [line.slug, line.sizeId, line.flavourId, JSON.stringify(line.mix ?? {}), line.eggless ? "eggless" : "", line.message].join("|");
    cartStore.write((prev) => {
      const found = prev.find((l) => l.key === key);
      if (found) return prev.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l));
      return [...prev, { ...line, key, qty }];
    });
    setToast({ id: Date.now(), text: `${line.name} added to cart` });
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    cartStore.write((prev) => prev.map((l) => (l.key === key ? { ...l, qty: Math.max(1, qty) } : l)));
  }, []);
  const remove = useCallback((key: string) => cartStore.write((prev) => prev.filter((l) => l.key !== key)), []);
  const clear = useCallback(() => cartStore.write(EMPTY), []);

  const value = useMemo(() => {
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
    const delivery = deliveryFor(subtotal, "delivery", settings.deliveryFee, settings.freeDeliveryOver);
    return { lines, count, subtotal, delivery, total: subtotal + delivery, add, setQty, remove, clear, toast, ready };
  }, [lines, add, setQty, remove, clear, toast, ready, settings.deliveryFee, settings.freeDeliveryOver]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}
