"use client";
import Link from "next/link";
import { cart } from "@/components/cart";
import { useCartProducts } from "@/components/useCartProducts";
import { money } from "@/lib/format";

export default function CartPage() {
  const { rows, subtotal, loading } = useCartProducts();
  if (loading) return <p className="text-gray-500">載入中…</p>;
  if (!rows.length)
    return (
      <div className="card mx-auto max-w-md text-center">
        <p className="mb-4 text-gray-500">購物車是空的</p>
        <Link href="/" className="btn-primary">去逛逛</Link>
      </div>
    );
  const invalid = rows.some((r) => !r.p || r.qty > r.p.stock);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-bold">購物車</h1>
      <div className="card divide-y divide-gray-100 p-0">
        {rows.map(({ id, qty, p }) => (
          <div key={id} className="flex gap-3 p-3">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p?.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="flex flex-1 flex-col gap-1">
              {p ? <Link href={`/products/${id}`} className="font-medium hover:text-brand">{p.name}</Link> : <span className="text-red-600">此商品已下架</span>}
              {p && <span className="text-sm text-gray-500">{money(p.price)}</span>}
              {p && qty > p.stock && <span className="text-sm text-red-600">庫存僅剩 {p.stock} 件</span>}
              <div className="mt-auto flex items-center gap-2">
                {p && (
                  <select className="input w-20 py-1" value={qty} onChange={(e) => cart.set(id, Number(e.target.value))}>
                    {Array.from({ length: Math.max(Math.min(p.stock, 20), qty) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                )}
                <button className="text-sm text-gray-500 hover:text-red-600" onClick={() => cart.remove(id)}>移除</button>
              </div>
            </div>
            <div className="font-medium">{p ? money(p.price * qty) : "—"}</div>
          </div>
        ))}
      </div>
      <div className="card flex items-center justify-between">
        <span>商品小計</span>
        <span className="text-xl font-bold text-accent">{money(subtotal)}</span>
      </div>
      <p className="text-right text-sm text-gray-500">運費於結帳時依取貨超商計算</p>
      <div className="flex justify-between">
        <Link href="/" className="btn-outline">繼續購物</Link>
        {invalid ? <span className="btn-primary opacity-50">請先修正購物車</span> : <Link href="/checkout" className="btn-accent px-8">前往結帳</Link>}
      </div>
    </div>
  );
}
