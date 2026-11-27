import Link from "next/link";
import { money } from "@/lib/format";
import type { ProductCard as P } from "@/lib/products";
import AddToCart from "./AddToCart";

export default function ProductCard({ p }: { p: P }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <Link href={`/products/${p.id}`} className="block aspect-square bg-gray-100">
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image} alt={p.name} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">無圖片</div>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link href={`/products/${p.id}`} className="line-clamp-2 text-sm font-medium hover:text-brand-dark">{p.name}</Link>
        {p.health_food_cert && <span className="badge w-fit bg-green-100 text-green-800">健康食品 {p.health_food_cert}</span>}
        <div className="mt-auto flex items-baseline gap-2">
          <span className="text-lg font-bold text-accent">{money(p.price)}</span>
          {p.compare_price && p.compare_price > p.price && <span className="text-xs text-gray-400 line-through">{money(p.compare_price)}</span>}
        </div>
        <AddToCart id={p.id} stock={p.stock} compact />
      </div>
    </div>
  );
}
