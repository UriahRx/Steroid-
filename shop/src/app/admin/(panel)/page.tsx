import Link from "next/link";
import Flash from "@/components/Flash";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { ecpayEnabled } from "@/lib/ecpay";
import { money } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const n = async (sql: string, ...p: string[]) => (await get<{ n: number }>(sql, ...p))!.n;
  const todayStart = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" }) + "T00:00:00+08:00").toISOString();
  const stats = [
    { label: "待付款", value: await n("SELECT COUNT(*) n FROM orders WHERE status='pending_payment'"), href: "/admin/orders?status=pending_payment" },
    { label: "付款待確認", value: await n("SELECT COUNT(*) n FROM orders WHERE status='payment_reported'"), href: "/admin/payments", hot: true },
    { label: "待出貨", value: await n("SELECT COUNT(*) n FROM orders WHERE status IN ('paid','shipment_created')"), href: "/admin/shipping", hot: true },
    { label: "今日已付款營收", value: money(await n("SELECT COALESCE(SUM(total),0) n FROM orders WHERE paid_at >= ?", todayStart)), href: "/admin/reports" },
  ];
  const low = await all<{ id: number; name: string; stock: number; low_stock_threshold: number }>(
    "SELECT id, name, stock, low_stock_threshold FROM products WHERE status='active' AND stock <= low_stock_threshold ORDER BY stock LIMIT 20");
  const s = await getSettings();
  const warnings: string[] = [];
  if (user.role === "admin") {
    if (!s.linepay_qr_path) warnings.push("尚未上傳 LINE Pay 付款碼（商店設定）");
    if (!ecpayEnabled()) warnings.push("尚未設定綠界物流（目前為手動填寫門市／手動出貨模式）");
    if (ecpayEnabled() && (!s.sender_name || !s.sender_phone)) warnings.push("尚未填寫寄件人姓名與手機（商店設定）");
    if (!process.env.ADMIN_PASSWORD && user.username === "admin") warnings.push("若仍使用預設密碼 changeme，請立即到「修改密碼」變更");
  }
  return (
    <div className="space-y-6">
      {sp.denied && <Flash err="您沒有權限使用該功能" />}
      <h1 className="text-xl font-bold">總覽</h1>
      {warnings.length > 0 && (
        <ul className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {warnings.map((w) => <li key={w}>⚠ {w}</li>)}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={`card hover:border-brand ${s.hot && s.value ? "border-accent" : ""}`}>
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className={`text-2xl font-bold ${s.hot && s.value ? "text-accent" : ""}`}>{s.value}</p>
          </Link>
        ))}
      </div>
      <section className="card">
        <h2 className="mb-2 font-bold">低庫存商品</h2>
        {low.length === 0 ? <p className="text-sm text-gray-500">目前沒有低庫存商品</p> : (
          <ul className="divide-y divide-gray-100 text-sm">
            {low.map((p) => (
              <li key={p.id} className="flex justify-between py-1.5">
                {user.role === "admin" ? <Link href={`/admin/products/${p.id}`} className="hover:text-brand">{p.name}</Link> : <span>{p.name}</span>}
                <span className={p.stock <= 0 ? "font-bold text-red-600" : "text-amber-700"}>剩 {p.stock}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
