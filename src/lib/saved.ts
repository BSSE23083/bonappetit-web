"use client";

import { useSyncExternalStore } from "react";

/** Cakes the customer marked with the heart. Kept in this browser only. */
const KEY = "ba_saved";
const NONE: string[] = [];
let cache: { raw: string | null; list: string[] } = { raw: null, list: NONE };
const listeners = new Set<() => void>();

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cache.list; // storage switched off: remembered until the page is closed
  }
  if (raw !== cache.raw) {
    let list = NONE;
    try {
      const v: unknown = JSON.parse(raw ?? "[]");
      if (Array.isArray(v)) list = v.map(String);
    } catch {
      /* unreadable: start again */
    }
    cache = { raw, list };
  }
  return cache.list;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

export function toggleSaved(slug: string) {
  const now = read();
  const list = now.includes(slug) ? now.filter((s) => s !== slug) : [...now, slug];
  const raw = JSON.stringify(list);
  try {
    localStorage.setItem(KEY, raw);
    cache = { raw, list };
  } catch {
    cache = { raw: cache.raw, list };
  }
  listeners.forEach((f) => f());
}

export function useSaved() {
  return useSyncExternalStore(subscribe, read, () => NONE);
}
