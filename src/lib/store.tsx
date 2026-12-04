"use client";

import { createContext, useContext } from "react";
import type { Flavour, ShopSettings } from "./data";
import { pickFlavours, prettyTime, whatsappHref } from "./data";

type Store = { settings: ShopSettings; flavours: Flavour[] };
const Ctx = createContext<Store | null>(null);

/** Shop-wide settings and flavours, loaded once on the server and shared with client components. */
export function StoreProvider({ value, children }: { value: Store; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return {
    ...s,
    cutoff: prettyTime(s.settings.orderCutoff),
    flavoursFor: (ids: string[]) => pickFlavours(s.flavours, ids),
    wa: (text?: string) => whatsappHref(s.settings.whatsappNumber, text),
  };
}
