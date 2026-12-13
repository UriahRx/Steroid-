import Link from "next/link";
import { money } from "@/lib/format";
import type { ProductCard as P } from "@/lib/products";
import AddToCart from "./AddToCart";
import BrandMark from "./shop/BrandMark";

export default function ProductCard({ p }: { p: P }) {
  return (
    <div className="kd-card">
      <Link href={`/products/${p.id}`} className="kd-card-arch" aria-label={p.name}>
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image} alt={p.name} loading="lazy" />
        ) : (
          <span className="kd-noimg"><BrandMark size={56} /></span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 px-1">
        {p.category_name && <span className="text-xs tracking-[0.2em] text-[var(--kd-ink-soft)]">{p.category_name}</span>}
        <Link href={`/products/${p.id}`} className="kd-card-name line-clamp-2">{p.name}</Link>
        {p.health_food_cert && <span className="badge w-fit bg-[var(--kd-cream)] text-[var(--kd-ink)]">健康食品 {p.health_food_cert}</span>}
        <div className="mt-auto flex items-baseline gap-2">
          <span className="kd-card-price">{money(p.price)}</span>
          {p.compare_price && p.compare_price > p.price && <span className="text-xs text-gray-400 line-through">{money(p.compare_price)}</span>}
        </div>
        <AddToCart id={p.id} stock={p.stock} compact />
      </div>
    </div>
  );
}
