import Link from "next/link";
import CartBadge from "@/components/CartBadge";
import BrandMark from "@/components/shop/BrandMark";
import IntroScript from "@/components/shop/IntroScript";
import Loader from "@/components/shop/Loader";
import Reveal from "@/components/shop/Reveal";
import RevealObserver from "@/components/shop/RevealObserver";
import { getSettings } from "@/lib/settings";
import "./shop.css";

export const dynamic = "force-dynamic";

function GoTop() {
  return (
    <a href="#top" className="kd-gotop" aria-label="回到頂端">
      <span className="ring">
        <svg className="kd-ring-text" viewBox="0 0 64 64" aria-hidden="true">
          <defs><path id="kd-ring" d="M32 32m-25 0a25 25 0 1 1 50 0a25 25 0 1 1-50 0" /></defs>
          <text fontSize="7.2" letterSpacing="2.2" fill="currentColor" fontFamily="var(--font-cormorant), serif">
            <textPath href="#kd-ring">KANG SU DE · PHARMACY · ONLINE ·</textPath>
          </text>
        </svg>
        <svg className="arrow" width="15" height="20" viewBox="0 0 15 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="M7.5 20V1M1 7.5 7.5 1 14 7.5" /></svg>
      </span>
      <span className="text">PAGE TOP</span>
    </a>
  );
}

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <div id="top" className="shop-theme flex min-h-screen flex-1 flex-col">
      <IntroScript />
      <Loader name={s.shop_name} />
      <div className="kd-header">
        {s.announcement && <div className="bg-[var(--kd-orange)] px-4 py-1.5 text-center text-sm tracking-widest text-white">{s.announcement}</div>}
        <header className="mx-auto flex max-w-[1440px] items-center gap-4 px-4 py-3 lg:px-10 lg:py-4">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex rounded-full bg-[var(--kd-cream)] p-1"><BrandMark size={30} /></span>
            <span className="text-xl font-bold tracking-[0.18em]">{s.shop_name}</span>
          </Link>
          <nav className="ml-auto hidden items-center gap-7 lg:flex" aria-label="主要">
            <Link href="/#kd-featured" className="kd-nav-link">精選推薦</Link>
            <Link href="/#kd-all" className="kd-nav-link">所有商品</Link>
            <Link href="/lookup" className="kd-nav-link">訂單查詢</Link>
          </nav>
          <search className="ml-auto hidden w-56 sm:block lg:ml-0">
            <form action="/" method="get">
              <input type="search" name="q" aria-label="搜尋商品" placeholder="搜尋商品、成分…" className="input !py-1.5" enterKeyHint="search" />
            </form>
          </search>
          <Link href="/lookup" className="ml-auto text-sm tracking-widest sm:ml-0 lg:hidden">訂單查詢</Link>
          <CartBadge />
        </header>
        <search className="block px-4 pb-3 sm:hidden">
          <form action="/" method="get">
            <input type="search" name="q" aria-label="搜尋商品" placeholder="搜尋商品、成分…" className="input" enterKeyHint="search" />
          </form>
        </search>
      </div>
      <main className="kd-main w-full flex-1">{children}</main>
      <footer className="kd-footer mt-20 border-t border-[var(--kd-line)]">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-12 lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:px-10">
          <Reveal from="top">
            <Link href="/" className="flex items-center gap-3">
              <BrandMark size={44} />
              <span className="text-2xl font-bold tracking-[0.2em]">{s.shop_name}</span>
            </Link>
          </Reveal>
          <Reveal from="top" delay={200}>
            <ul className="grid grid-cols-3 gap-x-2 gap-y-3 text-center text-[15px] tracking-[0.12em]">
              <li><Link href="/info/notice">購物須知</Link></li>
              <li><Link href="/info/returns">退換貨政策</Link></li>
              <li><Link href="/info/privacy">隱私權政策</Link></li>
              <li><Link href="/#kd-all">所有商品</Link></li>
              <li><Link href="/lookup">訂單查詢</Link></li>
              <li><Link href="/cart">購物車</Link></li>
            </ul>
          </Reveal>
          <Reveal from="top" delay={400} className="text-sm leading-7 tracking-wider lg:text-right">
            {s.shop_address && <p>地址／{s.shop_address}</p>}
            {s.shop_phone && <p>電話／{s.shop_phone}</p>}
            {s.shop_hours && <p>營業時間／{s.shop_hours}</p>}
          </Reveal>
        </div>
        <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-6 border-t border-[var(--kd-line)] px-5 py-8 lg:flex-row lg:justify-between lg:px-10">
          <Reveal from="bottom" delay={400} className="text-center text-xs leading-6 tracking-wider text-[var(--kd-ink-soft)] lg:text-left">
            <p>本站販售之商品為食品／保健食品，非藥品，不具醫療效能；如有身體不適請洽醫師或藥師。</p>
            <p>COPYRIGHT © {new Date().getFullYear()} {s.shop_name}</p>
          </Reveal>
          <Reveal from="bottom" delay={600}><GoTop /></Reveal>
        </div>
      </footer>
      <RevealObserver />
    </div>
  );
}
