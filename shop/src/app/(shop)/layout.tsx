import Link from "next/link";
import CartBadge from "@/components/CartBadge";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <>
      {s.announcement && <div className="bg-accent px-4 py-1.5 text-center text-sm text-white">{s.announcement}</div>}
      <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border-4 border-brand text-accent font-black">✚</span>
            <span className="text-xl font-bold tracking-wide text-brand">{s.shop_name}</span>
          </Link>
          <search className="ml-auto hidden flex-1 max-w-md sm:block">
            <form action="/" method="get">
              <input type="search" name="q" aria-label="搜尋商品" placeholder="搜尋商品、成分…" className="input" enterKeyHint="search" />
            </form>
          </search>
          <Link href="/lookup" className="ml-auto sm:ml-0 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100">訂單查詢</Link>
          <CartBadge />
        </div>
        <search className="block px-4 pb-3 sm:hidden">
          <form action="/" method="get">
            <input type="search" name="q" aria-label="搜尋商品" placeholder="搜尋商品、成分…" className="input" enterKeyHint="search" />
          </form>
        </search>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="mt-10 border-t border-gray-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm text-gray-600 sm:grid-cols-3">
          <div>
            <p className="mb-2 font-bold text-brand">{s.shop_name}</p>
            {s.shop_address && <p>地址：{s.shop_address}</p>}
            {s.shop_phone && <p>電話：{s.shop_phone}</p>}
            {s.shop_hours && <p>營業時間：{s.shop_hours}</p>}
          </div>
          <div className="space-y-1">
            <p className="mb-2 font-bold text-gray-800">購物說明</p>
            <p><Link href="/info/notice" className="hover:text-brand">購物須知</Link></p>
            <p><Link href="/info/returns" className="hover:text-brand">退換貨政策</Link></p>
            <p><Link href="/info/privacy" className="hover:text-brand">隱私權政策</Link></p>
          </div>
          <div className="text-xs text-gray-500">
            本站販售之商品為食品／保健食品，非藥品，不具醫療效能；如有身體不適請洽醫師或藥師。
          </div>
        </div>
      </footer>
    </>
  );
}
