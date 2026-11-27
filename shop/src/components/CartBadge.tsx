"use client";
import Link from "next/link";
import { useCart } from "./cart";

export default function CartBadge() {
  const lines = useCart();
  const n = lines.reduce((s, l) => s + l.qty, 0);
  return (
    <Link href="/cart" className="relative inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-brand-dark hover:bg-brand-light">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
      購物車
      {n > 0 && <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-accent px-1.5 text-center text-xs leading-5 text-white">{n}</span>}
    </Link>
  );
}
