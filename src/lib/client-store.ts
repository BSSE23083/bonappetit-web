"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** true after hydration on the client, false during server render. */
export function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

let todayCache: string | null = null;
const getToday = () => (todayCache ??= toISO(new Date()));

/** Today's date as yyyy-mm-dd on the client, "" on the server. */
export function useToday() {
  return useSyncExternalStore(noop, getToday, () => "");
}

export function toISO(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(iso: string, n: number) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function isRecent(isoTime: string, minutes: number) {
  return Date.now() - new Date(isoTime).getTime() < minutes * 60 * 1000;
}

/**
 * Tiny localStorage-backed store usable with useSyncExternalStore.
 * Swap for database calls later.
 */
export function createLocalStore<T>(key: string, fallback: T) {
  const listeners = new Set<() => void>();
  let raw: string | null | undefined;
  let value: T = fallback;

  const read = (): T => {
    if (typeof window === "undefined") return fallback;
    const next = localStorage.getItem(key);
    if (next !== raw) {
      raw = next;
      try {
        value = next ? (JSON.parse(next) as T) : fallback;
      } catch {
        value = fallback;
      }
    }
    return value;
  };

  const write = (next: T | ((prev: T) => T)) => {
    const v = typeof next === "function" ? (next as (p: T) => T)(read()) : next;
    localStorage.setItem(key, JSON.stringify(v));
    listeners.forEach((l) => l());
  };

  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => e.key === key && cb();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  };

  const useValue = () => useSyncExternalStore(subscribe, read, () => fallback);

  return { read, write, useValue };
}
