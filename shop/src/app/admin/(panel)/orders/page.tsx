import Link from "next/link";
import Flash from "@/components/Flash";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { fmtTime, money, STATUS_COLOR, STATUS_LABEL, STORE_LABEL } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

const TABS: (OrderStatus | "")[] = ["", "pending_payment", "payment_reported", "paid", "shipment_created", "shipped", "arrived", "completed", "cancelled", "returned"];

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const where: string[] = [];
  const params: string[] = [];
  if (sp.status) { where.push("status = ?"); params.push(sp.status); }
  if (sp.q) { where.push("(order_no LIKE ? OR customer_phone LIKE ? OR customer_name LIKE ?)"); params.push(`%${sp.q}%`, `%${sp.q}%`, `%${sp.q}%`); }
  if (sp.from) { where.push("created_at >= ?"); params.push(new Date(`${sp.from}T00:00:00+08:00`).toISOString()); }
  if (sp.to) { where.push("created_at < ?"); params.push(new Date(new Date(`${sp.to}T00:00:00+08:00`).getTime() + 86400_000).toISOString()); }
  const rows = await all<Order>(`SELECT * FROM orders ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id DESC LIMIT 300`, ...params);
  const exportQs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && ["status", "q", "from", "to"].includes(k)) as [string, string][]).toString();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">訂單管理</h1>
        <a href={`/admin/export/orders?${exportQs}`} className="btn-outline">匯出 CSV</a>
      </div>
      <Flash msg={sp.msg} err={sp.err} />
      <div className="flex gap-1 overflow-x-auto text-sm">
        {TABS.map((t) => (
          <Link key={t} href={t ? `/admin/orders?status=${t}` : "/admin/orders"}
            className={`shrink-0 rounded-lg px-3 py-1.5 ${(sp.status ?? "") === t ? "bg-brand text-white" : "bg-white border border-gray-200"}`}>
            {t ? STATUS_LABEL[t] : "全部"}
          </Link>
        ))}
      </div>
      <form className="flex flex-wrap gap-2">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input name="q" defaultValue={sp.q} placeholder="訂單號／手機／姓名" className="input w-52" />
        <input name="from" type="date" defaultValue={sp.from} className="input w-40" />
        <input name="to" type="date" defaultValue={sp.to} className="input w-40" />
        <button className="btn-outline">搜尋</button>
      </form>
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead><tr><th>訂單編號</th><th>下單時間</th><th>顧客</th><th>門市</th><th>金額</th><th>狀態</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/admin/orders/${o.id}`} className="font-medium text-brand-dark hover:underline">{o.order_no}</Link></td>
                <td className="whitespace-nowrap">{fmtTime(o.created_at)}</td>
                <td>{o.customer_name}<span className="block text-xs text-gray-500">{o.customer_phone}</span></td>
                <td className="whitespace-nowrap">{STORE_LABEL[o.store_type]} {o.store_name}</td>
                <td>{money(o.total)}</td>
                <td><span className={`badge ${STATUS_COLOR[o.status]}`}>{STATUS_LABEL[o.status]}</span></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="py-6 text-center text-gray-500">沒有訂單</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
