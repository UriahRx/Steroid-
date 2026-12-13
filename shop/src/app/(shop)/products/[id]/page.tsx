import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCart from "@/components/AddToCart";
import Gallery from "@/components/Gallery";
import { money } from "@/lib/format";
import { getVisible } from "@/lib/products";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getVisible(Number(id));
  if (!p) notFound();
  const sections: [string, string][] = [
    ["商品介紹", p.description], ["成分", p.ingredients], ["食用方式", p.usage], ["注意事項", p.caution],
  ];
  return (
    <div className="space-y-6">
      <nav className="text-sm text-gray-500">
        <Link href="/" className="hover:text-brand">首頁</Link>
        {p.category_name && <> / <Link href={`/?c=${p.category_id}`} className="hover:text-brand">{p.category_name}</Link></>}
      </nav>
      <div className="grid gap-6 md:grid-cols-2">
        <Gallery images={p.images.map((i) => i.path)} name={p.name} />
        <div className="space-y-4">
          <h1 className="text-2xl font-bold">{p.name}</h1>
          {p.short_desc && <p className="text-gray-600 whitespace-pre-line">{p.short_desc}</p>}
          {p.health_food_cert && <p className="badge bg-green-100 text-green-800">健康食品認證 {p.health_food_cert}</p>}
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-accent">{money(p.price)}</span>
            {p.compare_price && p.compare_price > p.price && <span className="text-gray-400 line-through">{money(p.compare_price)}</span>}
          </div>
          <AddToCart id={p.id} stock={p.stock} />
          <ul className="space-y-1 rounded-lg bg-brand-light p-3 text-sm text-brand-dark">
            <li>✓ 7-ELEVEN／全家 超商取貨</li>
            <li>✓ LINE Pay 付款</li>
            <li>✓ 藥局專業把關</li>
          </ul>
        </div>
      </div>
      <div className="space-y-4">
        {sections.filter(([, v]) => v).map(([t, v]) => (
          <section key={t} className="card">
            <h2 className="mb-2 font-bold text-brand-dark">{t}</h2>
            <div className="whitespace-pre-line text-sm leading-relaxed text-gray-700">{v}</div>
          </section>
        ))}
        <p className="text-xs text-gray-500">本產品為食品，非藥品，不具治療疾病之功效。</p>
      </div>
    </div>
  );
}
