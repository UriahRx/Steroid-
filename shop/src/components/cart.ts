"use client";
import { useSyncExternalStore } from "react";

export type CartLine = { id: number; qty: number };
const KEY = "kd_cart";
const EVT = "kd-cart-change";

function read(): CartLine[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
function write(lines: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(lines.filter((l) => l.qty > 0)));
  cache = null;
  window.dispatchEvent(new Event(EVT));
}
let cache: string | null = null;
let cacheVal: CartLine[] = [];
function snapshot(): CartLine[] {
  const raw = localStorage.getItem(KEY) || "[]";
  if (raw !== cache) { cache = raw; cacheVal = read(); }
  return cacheVal;
}
const EMPTY: CartLine[] = [];

export function useCart(): CartLine[] {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(EVT, cb);
      window.addEventListener("storage", cb);
      return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
    },
    snapshot,
    () => EMPTY,
  );
}

export const cart = {
  add(id: number, qty = 1) {
    const lines = read();
    const l = lines.find((x) => x.id === id);
    if (l) l.qty += qty; else lines.push({ id, qty });
    write(lines);
  },
  set(id: number, qty: number) {
    write(read().map((l) => (l.id === id ? { ...l, qty } : l)));
  },
  remove(id: number) { write(read().filter((l) => l.id !== id)); },
  clear() { write([]); },
};
