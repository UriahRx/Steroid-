import Link from "next/link";
import { redirect } from "next/navigation";
import { logout, requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { expireOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";
export const metadata = { title: "管理後台", robots: { index: false } };

async function doLogout() {
  "use server";
  await logout();
  redirect("/admin/login");
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  await expireOrders();
  const count = async (status: string) => (await get<{ n: number }>("SELECT COUNT(*) n FROM orders WHERE status = ?", status))!.n;
  const reported = await count("payment_reported");
  const toShip = (await count("paid")) + (await count("shipment_created"));
  const admin = user.role === "admin";
  const nav: [string, string, number?][] = [
    ["/admin", "總覽"],
    ["/admin/orders", "訂單管理"],
    ...(admin ? [["/admin/payments", "付款對帳", reported] as [string, string, number]] : []),
    ["/admin/shipping", "出貨工作台", toShip],
    ...(admin ? ([
      ["/admin/products", "商品管理"],
      ["/admin/categories", "商品分類"],
      ["/admin/reports", "報表"],
      ["/admin/settings", "商店設定"],
      ["/admin/users", "帳號權限"],
      ["/admin/audit", "操作紀錄"],
    ] as [string, string][]) : []),
    ["/admin/account", "修改密碼"],
  ];
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="no-print border-b border-gray-200 bg-white md:w-52 md:border-b-0 md:border-r">
        <div className="px-4 py-4">
          <Link href="/admin" className="font-bold text-brand">康速得 管理後台</Link>
          <p className="mt-1 text-xs text-gray-500">{user.name || user.username}（{admin ? "管理員" : "出貨人員"}）</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col">
          {nav.map(([href, label, n]) => (
            <Link key={href} href={href} className="flex shrink-0 items-center justify-between rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-brand-light">
              {label}
              {!!n && <span className="ml-2 rounded-full bg-accent px-1.5 text-xs text-white">{n}</span>}
            </Link>
          ))}
          <Link href="/" target="_blank" className="shrink-0 rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100">前往前台 ↗</Link>
          <form action={doLogout}><button className="w-full shrink-0 rounded-lg px-3 py-2 text-left text-sm text-gray-500 hover:bg-gray-100">登出</button></form>
        </nav>
      </aside>
      <div className="min-w-0 flex-1 p-4 md:p-6">{children}</div>
    </div>
  );
}
