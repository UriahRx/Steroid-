import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { fmtTime, STORE_LABEL } from "@/lib/format";
import type { Order, OrderItem } from "@/lib/types";
import PrintButton from "@/components/PrintButton";

export default async function Picking({ searchParams }: { searchParams: Promise<{ ids?: string | string[] }> }) {
  await requireUser();
  const sp = await searchParams;
  const ids = (Array.isArray(sp.ids) ? sp.ids : sp.ids ? [sp.ids] : []).map(Number).filter(Boolean);
  if (!ids.length) return <p>請先勾選訂單</p>;
  const ph = ids.map(() => "?").join(",");
  const orders = await all<Order & { tracking_code: string | null }>(
    `SELECT o.*, s.tracking_code FROM orders o LEFT JOIN shipments s ON s.order_id = o.id WHERE o.id IN (${ph}) ORDER BY o.id`, ...ids);
  const items = await all<OrderItem>(`SELECT * FROM order_items WHERE order_id IN (${ph})`, ...ids);
  const agg = new Map<string, { name: string; sku: string | null; qty: number }>();
  for (const it of items) {
    const k = `${it.product_id}`;
    const a = agg.get(k) ?? { name: it.name, sku: it.sku, qty: 0 };
    a.qty += it.qty;
    agg.set(k, a);
  }
  return (
    <div className="max-w-3xl space-y-6 bg-white p-4">
      <div className="no-print flex justify-between"><h1 className="text-xl font-bold">揀貨單</h1><PrintButton /></div>
      <section>
        <h2 className="mb-2 font-bold">① 揀貨總表（{orders.length} 筆訂單）　{fmtTime(new Date().toISOString())}</h2>
        <table className="table border">
          <thead><tr><th>品名</th><th>SKU</th><th>總數量</th><th>✓</th></tr></thead>
          <tbody>{[...agg.values()].sort((a, b) => (a.sku ?? "").localeCompare(b.sku ?? "")).map((a) => (
            <tr key={a.name}><td>{a.name}</td><td>{a.sku}</td><td className="text-lg font-bold">{a.qty}</td><td>☐</td></tr>
          ))}</tbody>
        </table>
      </section>
      <section className="space-y-3">
        <h2 className="font-bold">② 逐單裝箱明細</h2>
        {orders.map((o) => (
          <div key={o.id} className="break-inside-avoid rounded border border-gray-400 p-3 text-sm">
            <div className="flex justify-between font-bold"><span>{o.order_no}</span><span>{o.tracking_code ?? ""}</span></div>
            <p>{o.customer_name}　{o.customer_phone}　{STORE_LABEL[o.store_type]} {o.store_name}（{o.store_id}）</p>
            <ul className="mt-1 list-disc pl-5">
              {items.filter((i) => i.order_id === o.id).map((i) => <li key={i.id}>{i.name} × <b>{i.qty}</b></li>)}
            </ul>
            {o.note && <p className="mt-1">備註：{o.note}</p>}
          </div>
        ))}
      </section>
    </div>
  );
}
