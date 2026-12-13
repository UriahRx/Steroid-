import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import BrandMark from "@/components/shop/BrandMark";
import Hero from "@/components/shop/Hero";
import KdButton from "@/components/shop/KdButton";
import Reveal from "@/components/shop/Reveal";
import { money } from "@/lib/format";
import { listCategories, listVisible, type ProductCard as P } from "@/lib/products";
import { getSettings } from "@/lib/settings";

const SORTS: [string, string][] = [["", "推薦"], ["hot", "熱銷"], ["new", "最新"], ["price_asc", "價格低→高"], ["price_desc", "價格高→低"]];

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const categoryId = Number(sp.c) || undefined;
  const q = sp.q?.trim() || undefined;
  const sort = sp.sort;
  const [categories, s] = await Promise.all([listCategories(), getSettings()]);
  const filtered = !!(categoryId || q || sort);
  const products = await listVisible({ categoryId, q, sort });
  const qs = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { c: sp.c, q: sp.q, sort: sp.sort, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    const str = u.toString();
    return str ? `/?${str}#kd-all` : "/#kd-all";
  };

  const catalog = (
    <section id="kd-all" className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pt-20 lg:px-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <Reveal from="top" className="kd-title-box">
          <div className="kd-display">{q ? "Search" : "All Items"}</div>
          <h2 className="kd-zh">{q ? `「${q}」的搜尋結果` : "所有商品"}<span className="ml-3 text-sm tracking-normal text-[var(--kd-ink-soft)]">{products.length} 項</span></h2>
        </Reveal>
        <Reveal from="bottom" delay={200} className="flex flex-wrap gap-1 text-sm">
          {SORTS.map(([v, l]) => (
            <Link key={v} href={qs({ sort: v || undefined })} className={`kd-chip ${(sort ?? "") === v ? "on" : ""}`}>{l}</Link>
          ))}
        </Reveal>
      </div>
      <Reveal from="bottom" className="mb-10 flex flex-wrap gap-2">
        <Link href={qs({ c: undefined })} className={`kd-chip ${!categoryId ? "on" : ""}`}>全部</Link>
        {categories.map((c) => (
          <Link key={c.id} href={qs({ c: String(c.id) })} className={`kd-chip ${categoryId === c.id ? "on" : ""}`}>{c.name}</Link>
        ))}
      </Reveal>
      {products.length === 0 ? (
        <p className="py-16 text-center tracking-widest text-[var(--kd-ink-soft)]">目前沒有符合的商品</p>
      ) : (
        <Reveal from="bottom">
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
            {products.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        </Reveal>
      )}
    </section>
  );

  if (filtered) return <div className="kd-home pb-10">{catalog}</div>;

  const featured = await listVisible({ featured: true, limit: 4 });
  const withImg = (list: P[]) => list.filter((p) => p.image);
  const heroProducts = [...withImg(featured), ...withImg(products).filter((p) => !featured.some((f) => f.id === p.id)), ...featured, ...products].slice(0, 2);
  const freeAt = Number(s.free_shipping_threshold) || 0;
  const fee = Number(s.shipping_fee_UNIMARTC2C) || 0;

  return (
    <div className="kd-home">
      <Hero shopName={s.shop_name} products={heroProducts} />
      <div id="kd-main" />

      {featured.length > 0 && (
        <section id="kd-featured" className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pt-24 lg:px-10">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <Reveal from="top" className="kd-title-box">
              <div className="kd-display">Featured<br />Selection</div>
              <h2 className="kd-zh">藥師推薦，每天的好習慣</h2>
            </Reveal>
            <Reveal from="bottom" delay={200}><KdButton href="/#kd-all">查看全部</KdButton></Reveal>
          </div>
          <Reveal from="bottom">
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
              {featured.map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
          </Reveal>
        </section>
      )}

      {catalog}

      <section className="kd-dark mt-28 overflow-hidden">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-20 lg:grid-cols-[300px_1fr] lg:px-10">
          <div className="flex flex-col gap-8">
            <div className="flex gap-6">
              <Reveal from="top" className="flex gap-4">
                <div className="kd-display kd-vertical text-[clamp(56px,6vw,80px)]">Guide</div>
                <div className="kd-vertical self-end text-[15px] tracking-[0.3em] opacity-80">購物流程</div>
              </Reveal>
              <Reveal from="bottom" delay={200} className="kd-vertical text-lg font-medium leading-9 tracking-[0.25em]">
                <p>線上選購，</p><p>到店取貨一樣安心。</p>
              </Reveal>
            </div>
            <Reveal from="bottom" delay={300}><KdButton href="/info/notice" light small>購物須知</KdButton></Reveal>
          </div>
          <Reveal from="left" delay={400}>
            <ol className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["選購商品", "加入購物車後結帳，填寫收件人與手機。"],
                ["選擇取貨門市", "7-ELEVEN 或全家，選好想取貨的門市。"],
                ["LINE Pay 付款", `下單後 ${s.payment_hours} 小時內掃描 QR Code 付款並回報。`],
                ["超商取貨", "確認收款後出貨，到店出示手機號碼取貨。"],
              ].map(([t, d], i) => (
                <li key={t} className="kd-guide-card flex flex-col gap-4 p-6">
                  <span className="num">0{i + 1}</span>
                  <span className="bar" />
                  <h3 className="text-lg font-bold tracking-[0.15em]">{t}</h3>
                  <p className="text-sm leading-7 tracking-wider text-[var(--kd-ink-soft)]">{d}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] items-center gap-14 px-5 pt-28 lg:grid-cols-2 lg:px-10">
        <div className="space-y-6">
          <Reveal from="top" className="kd-title-box">
            <div className="kd-display">About<br />Us</div>
            <span className="kd-zh">關於我們</span>
          </Reveal>
          <Reveal from="bottom" delay={200}><h2 className="text-2xl font-bold tracking-[0.15em]">懂您所需，信賴之選</h2></Reveal>
          <Reveal from="bottom" delay={400} className="space-y-8">
            <p className="max-w-md text-[15px] leading-8 tracking-wider text-[var(--kd-ink-soft)]">
              {s.shop_name}希望成為社區的健康顧問。我們以藥局的專業挑選日常保健食品，線上下單、LINE Pay 付款、超商取貨，讓照顧自己更簡單。
            </p>
            <KdButton href="/info/notice">購物須知</KdButton>
          </Reveal>
        </div>
        <Reveal from="right" delay={400} className="relative mx-auto aspect-square w-full max-w-[520px]">
          <div className="kd-blob absolute left-[2%] top-[4%] h-[38%] w-[38%] bg-[var(--kd-sand)]" />
          <div className="kd-blob absolute bottom-[6%] right-[0%] h-[30%] w-[30%] bg-[#d79a6e]" />
          <div className="kd-blob absolute inset-[12%] flex flex-col items-center justify-center gap-4 bg-[var(--kd-ink)] text-[var(--kd-cream)]">
            <span className="rounded-full bg-[var(--kd-cream)] p-3"><BrandMark size={84} /></span>
            <span className="text-3xl font-bold tracking-[0.3em]">{s.shop_name}</span>
            <span className="kd-display text-base tracking-[0.3em]">Consultant Pharmacy</span>
          </div>
        </Reveal>
      </section>

      <section className="mx-auto mt-28 max-w-[1440px] px-5 lg:px-10">
        <div className="grid overflow-hidden rounded-[28px] bg-[var(--kd-orange)] text-[var(--kd-cream)] lg:grid-cols-[1fr_1.2fr]">
          <div className="flex flex-col justify-between gap-8 p-8 lg:p-14">
            <div className="space-y-3">
              <Reveal from="top"><div className="kd-display text-[clamp(48px,6vw,80px)] text-white">Shop<br />Info</div></Reveal>
              <Reveal from="bottom" delay={200}><h2 className="text-lg tracking-[0.3em]">購物資訊</h2></Reveal>
            </div>
            <Reveal from="left" delay={300}><KdButton href="/lookup" light>查詢訂單</KdButton></Reveal>
          </div>
          <Reveal from="bottom" delay={500} className="bg-[rgb(0_0_0/0.08)] p-8 lg:p-14">
            <dl className="divide-y divide-[rgb(255_255_255/0.25)] text-[15px] tracking-wider">
              {[
                ["取貨方式", "7-ELEVEN／全家 超商店到店"],
                ["付款方式", "LINE Pay 掃碼付款"],
                ["運費", freeAt ? `${money(fee)}，滿 ${money(freeAt)} 免運` : money(fee)],
                ...(s.shop_phone ? [["客服電話", s.shop_phone]] : []),
                ...(s.shop_address ? [["門市地址", s.shop_address]] : []),
                ...(s.shop_hours ? [["營業時間", s.shop_hours]] : []),
              ].map(([k, v]) => (
                <div key={k} className="flex gap-6 py-4"><dt className="w-20 shrink-0 opacity-75">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
