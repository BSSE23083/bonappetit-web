"use client";

import { createLocalStore } from "./client-store";

/**
 * Codes of orders and custom requests placed on this device, so the
 * "My account" page can list them without a customer login.
 * The orders themselves live in the database.
 */
type Mine = { orders: string[]; requests: string[] };
const EMPTY: Mine = { orders: [], requests: [] };
const store = createLocalStore<Mine>("ba-mine-v1", EMPTY);

export const useMine = store.useValue;

export function rememberOrder(code: string) {
  store.write((m) => ({ ...m, orders: [code, ...m.orders.filter((c) => c !== code)].slice(0, 50) }));
}

export function rememberRequest(code: string) {
  store.write((m) => ({ ...m, requests: [code, ...m.requests.filter((c) => c !== code)].slice(0, 50) }));
}

export const ORDER_STEPS = ["Placed", "Confirmed", "Baking", "Ready", "Out for delivery", "Delivered"] as const;
