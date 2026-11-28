import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { listCategories, listVisible } from "@/lib/products";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const categoryId = Number(sp.c) || undefined;
  const q = sp.q?.trim() || undefined;
  const sort = sp.sort;
  const categories = await listCategories();
  const filtered = !!(categoryId || q || sort);
  const featured = filtered ? [] : await listVisible({ featured: true, limit: 8 });
  const products = await listVisible({ categoryId, q, sort });
  const qs = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { c: sp.c, q: sp.q, sort: sp.sort, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `/?${s}` : "/";
  };

  return (
    <div className="space-y-8">
      {!filtered && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/banner.jpg" alt="康速得藥局" width={1856} height={445} fetchPriority="high" className="w-full rounded-2xl border border-gray-200 bg-white object-cover" />
      )}

      <div className="flex flex-wrap gap-2">
        <Link href={qs({ c: undefined })} className={`badge px-3 py-1.5 text-sm ${!categoryId ? "bg-brand text-white" : "bg-white border border-gray-300 text-gray-700"}`}>全部</Link>
        {categories.map((c) => (
          <Link key={c.id} href={qs({ c: String(c.id) })}
            className={`badge px-3 py-1.5 text-sm ${categoryId === c.id ? "bg-brand text-white" : "bg-white border border-gray-300 text-gray-700"}`}>{c.name}</Link>
        ))}
      </div>

      {featured.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-brand-dark">精選推薦</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {featured.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-brand-dark">{q ? `「${q}」的搜尋結果` : "所有商品"}<span className="ml-2 text-sm font-normal text-gray-500">{products.length} 項</span></h2>
          <div className="flex gap-1 text-sm">
            {[["", "推薦"], ["hot", "熱銷"], ["new", "最新"], ["price_asc", "價格低→高"], ["price_desc", "價格高→低"]].map(([v, l]) => (
              <Link key={v} href={qs({ sort: v || undefined })} className={`rounded px-2 py-1 ${(sort ?? "") === v ? "bg-brand-light text-brand-dark font-medium" : "text-gray-600 hover:bg-gray-100"}`}>{l}</Link>
            ))}
          </div>
        </div>
        {products.length === 0 ? (
          <p className="card text-center text-gray-500">目前沒有符合的商品</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </section>
    </div>
  );
}
