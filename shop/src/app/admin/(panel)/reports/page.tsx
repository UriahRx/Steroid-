import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { money } from "@/lib/format";

export default async function Reports({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const days = Math.min(Math.max(Number(sp.days) || 30, 1), 365);
  const since = new Date(Date.now() - days * 86400_000).toISOString();
  const PAID = "o.paid_at IS NOT NULL AND o.status NOT IN ('cancelled')";
  const daily = await all<{ d: string; n: number; total: number }>(
    `SELECT date(o.paid_at, '+8 hours') d, COUNT(*) n, SUM(o.total) total FROM orders o WHERE ${PAID} AND o.paid_at >= ? GROUP BY d ORDER BY d DESC`, since);
  const top = await all<{ name: string; qty: number; amount: number }>(
    `SELECT oi.name, SUM(oi.qty) qty, SUM(oi.qty * oi.price) amount FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE ${PAID} AND o.paid_at >= ? GROUP BY oi.product_id ORDER BY qty DESC LIMIT 20`, since);
  const total = daily.reduce((s, d) => s + d.total, 0);
  const count = daily.reduce((s, d) => s + d.n, 0);
  const max = Math.max(...daily.map((d) => d.total), 1);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-bold">銷售報表</h1>
        {[7, 30, 90, 365].map((d) => (
          <a key={d} href={`?days=${d}`} className={`rounded px-3 py-1 text-sm ${d === days ? "bg-brand text-white" : "border bg-white"}`}>近 {d} 天</a>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="card"><p className="text-sm text-gray-500">營收（已收款）</p><p className="text-2xl font-bold">{money(total)}</p></div>
        <div className="card"><p className="text-sm text-gray-500">訂單數</p><p className="text-2xl font-bold">{count}</p></div>
        <div className="card"><p className="text-sm text-gray-500">客單價</p><p className="text-2xl font-bold">{money(count ? Math.round(total / count) : 0)}</p></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 font-bold">每日營收</h2>
          <table className="table"><tbody>{daily.map((d) => (
            <tr key={d.d}>
              <td className="w-24 whitespace-nowrap">{d.d}</td>
              <td><div className="h-3 rounded bg-brand" style={{ width: `${(d.total / max) * 100}%` }} /></td>
              <td className="w-28 text-right">{money(d.total)}</td><td className="w-14 text-right text-gray-500">{d.n} 單</td>
            </tr>
          ))}</tbody></table>
          {!daily.length && <p className="text-sm text-gray-500">此期間無資料</p>}
        </section>
        <section className="card">
          <h2 className="mb-2 font-bold">熱銷商品</h2>
          <table className="table">
            <thead><tr><th>商品</th><th>數量</th><th>金額</th></tr></thead>
            <tbody>{top.map((t) => <tr key={t.name}><td>{t.name}</td><td>{t.qty}</td><td>{money(t.amount)}</td></tr>)}</tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
