"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { cart, useCart } from "./cart";

export default function AddToCart({ id, stock, compact }: { id: number; stock: number; compact?: boolean }) {
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  const lines = useCart();
  const router = useRouter();
  const inCart = lines.find((l) => l.id === id)?.qty ?? 0;
  const max = Math.max(stock - inCart, 0);

  if (stock <= 0) return <button className="btn-outline w-full" disabled>已售完</button>;

  const add = (go?: boolean) => {
    if (qty > max) return;
    cart.add(id, qty);
    setDone(true);
    setTimeout(() => setDone(false), 1500);
    if (go) router.push("/cart");
  };

  if (compact)
    return (
      <button className="btn-primary w-full btn-sm py-2" disabled={max <= 0} onClick={() => { cart.add(id, 1); setDone(true); setTimeout(() => setDone(false), 1200); }}>
        {done ? "已加入 ✓" : max <= 0 ? "已達庫存上限" : "加入購物車"}
      </button>
    );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-600">數量</span>
        <div className="flex items-center rounded-lg border border-gray-300">
          <button type="button" aria-label="減少數量" className="px-3 py-1.5" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
          <input aria-label="數量" className="w-12 text-center outline-none" style={{ fontSize: "max(1rem, 1em)" }} value={qty} inputMode="numeric"
            onChange={(e) => setQty(Math.max(1, Math.min(Number(e.target.value.replace(/\D/g, "")) || 1, Math.max(max, 1))))} />
          <button type="button" aria-label="增加數量" className="px-3 py-1.5" onClick={() => setQty((q) => Math.min(q + 1, Math.max(max, 1)))}>+</button>
        </div>
        <span className="text-xs text-gray-500">{stock <= 10 ? `僅剩 ${stock} 件` : "現貨供應"}</span>
      </div>
      {max <= 0 ? (
        <p className="text-sm text-amber-700">購物車內數量已達庫存上限</p>
      ) : (
        <div className="flex gap-2">
          <button className="btn-outline flex-1 py-3" onClick={() => add()}>{done ? "已加入 ✓" : "加入購物車"}</button>
          <button className="btn-accent flex-1 py-3" onClick={() => add(true)}>立即購買</button>
        </div>
      )}
    </div>
  );
}
