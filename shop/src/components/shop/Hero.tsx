import Link from "next/link";
import type { ProductCard } from "@/lib/products";
import BrandMark from "./BrandMark";

function Cross({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M10 5v10M5 10h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function Side({ p, side, title, label }: { p?: ProductCard; side: "left" | "right"; title: string; label: string }) {
  const name = p ? (p.name.length > 9 ? p.name.slice(0, 9) + "…" : p.name) : "";
  return (
    <div className={`kd-side ${side}`}>
      <div className="kd-inner-block">
        <div className="kd-deco-wrap">
          <div className="kd-deco-text"><span>{label}　{name}</span></div>
        </div>
        <div className="kd-img-box">
          <div className="kd-side-title">{title}</div>
          {p ? (
            <Link href={`/products/${p.id}`} className="kd-img" aria-label={p.name}>
              {p.image
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={p.image} alt={p.name} fetchPriority="high" />
                : <span className="flex h-full items-center justify-center"><BrandMark size={72} /></span>}
            </Link>
          ) : (
            <span className="kd-img flex items-center justify-center"><BrandMark size={72} /></span>
          )}
        </div>
      </div>
    </div>
  );
}

/** 首頁主視覺：動作對應參考站 bannerArea（數值見 spec.md）；內容、圖形、配色都是康速得的 */
export default function Hero({ shopName, products }: { shopName: string; products: ProductCard[] }) {
  const chars = shopName.replace(/藥局$/, "");
  return (
    <section className="kd-hero" aria-label={shopName}>
      <div className="kd-hero-bg" />
      <div className="kd-hero-paper" />
      <div className="kd-hero-grid">
        <Side p={products[0]} side="left" title="藥師嚴選" label="今日推薦" />
        <div className="kd-center">
          <div className="kd-top-text">
            <div className="kd-tt-text"><p>懂您所需，信賴之選。一起成為社區的健康顧問。</p></div>
            <div className="kd-tt-logo">
              <BrandMark size={58} />
              <span className="kd-logo-chars">{Array.from(chars).map((ch, i) => <span key={i}>{ch}</span>)}</span>
              <span className="kd-logo-sub">CONSULTANT PHARMACY</span>
            </div>
            <div className="kd-tt-since">
              <p>Consultant<br />Pharmacy</p>
              <span className="rule" />
              <p>Online<br />Store</p>
              <p className="mt-auto">From<br />Taiwan</p>
            </div>
          </div>
          <div className="kd-hero-txt">
            <div className="kd-sub">\ 藥師把關的日常保健 /</div>
            <div><h1><Cross />{shopName}線上選物<Cross /></h1></div>
            <div className="kd-row"><p>超商取貨</p><span aria-hidden="true">×</span><p>LINE Pay 付款</p></div>
          </div>
          <div className="kd-small" aria-hidden="true">
            <div>
              <svg viewBox="0 0 110 60"><rect x="8" y="16" width="94" height="30" rx="15" fill="#d79a6e" transform="rotate(-12 55 31)" /><rect x="55" y="16" width="47" height="30" rx="0" fill="#e7e6dc" opacity=".6" transform="rotate(-12 55 31)" /></svg>
            </div>
            <div>
              <svg viewBox="0 0 110 60"><path d="M20 48C30 14 72 6 96 12 88 40 56 58 20 48Z" fill="#5f7b78" /><path d="M24 46C46 34 66 24 90 14" stroke="#e7e6dc" strokeWidth="2" fill="none" /></svg>
            </div>
          </div>
          <a href="#kd-main" className="kd-scroll" aria-label="往下捲動"><span className="text">SCROLL</span><span className="line" /></a>
        </div>
        <Side p={products[1]} side="right" title="安心保健" label="熱門選品" />
      </div>
    </section>
  );
}
