"use client";
import { useEffect, useState } from "react";
import { useCart } from "./cart";

export type CartProduct = { id: number; name: string; price: number; stock: number; image: string | null };

export function useCartProducts() {
  const lines = useCart();
  const [products, setProducts] = useState<Record<number, CartProduct> | null>(null);
  const key = lines.map((l) => l.id).sort().join(",");
  useEffect(() => {
    if (!key) { setProducts({}); return; }
    let alive = true;
    fetch(`/api/products?ids=${key}`).then((r) => r.json()).then((d: { products: CartProduct[] }) => {
      if (alive) setProducts(Object.fromEntries(d.products.map((p) => [p.id, p])));
    });
    return () => { alive = false; };
  }, [key]);
  const rows = products ? lines.map((l) => ({ ...l, p: products[l.id] })) : [];
  const subtotal = rows.reduce((s, r) => s + (r.p ? r.p.price * r.qty : 0), 0);
  return { lines, rows, subtotal, loading: products === null };
}
