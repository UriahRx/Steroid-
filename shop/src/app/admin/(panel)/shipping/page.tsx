import Link from "next/link";
import Flash from "@/components/Flash";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { ecpayEnabled } from "@/lib/ecpay";
import { fmtTime, money, STORE_LABEL } from "@/lib/format";
import type { Order } from "@/lib/types";
import SelectAll from "@/components/SelectAll";
import { batchShippedAction, createShipmentsAction } from "./actions";

export default async function Shipping({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const tab = sp.tab === "created" ? "created" : "paid";
  const rows = await all<Order & { items: string; tracking_code: string | null; provider: string | null }>(
    `SELECT o.*, s.tracking_code, s.provider,
       (SELECT GROUP_CONCAT(name || ' ×' || qty, '、') FROM order_items WHERE order_id = o.id) items
     FROM orders o LEFT JOIN shipments s ON s.order_id = o.id
     WHERE o.status = ? ORDER BY o.paid_at, o.id`, tab === "paid" ? "paid" : "shipment_created");
  const ecpay = ecpayEnabled();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">出貨工作台</h1>
      <Flash msg={sp.msg} err={sp.err} />
      <div className="flex gap-2 text-sm">
        <Link href="/admin/shipping" className={`rounded-lg px-4 py-2 ${tab === "paid" ? "bg-brand text-white" : "bg-white border"}`}>① 待出貨</Link>
        <Link href="/admin/shipping?tab=created" className={`rounded-lg px-4 py-2 ${tab === "created" ? "bg-brand text-white" : "bg-white border"}`}>② 已建物流單／待寄出</Link>
      </div>
      <p className="text-sm text-gray-600">
        {tab === "paid"
          ? `勾選已確認收款的訂單 → 「建立物流單」${ecpay ? "（自動向綠界取得寄貨編號）" : "（目前為手動模式：請於交貨便建立寄件後，在訂單內填寫寄件代碼）"}`
          : "列印揀貨單撿貨包裝 → 列印託運單貼箱 → 送至超商寄件 → 勾選「標記已出貨」（系統會通知顧客）"}
      </p>

      <form className="card overflow-x-auto p-0" action={tab === "paid" ? createShipmentsAction : batchShippedAction}>
        <div className="flex flex-wrap gap-2 border-b border-gray-100 p-3">
          {tab === "paid" ? (
            <button className="btn-primary">建立物流單</button>
          ) : (
            <>
              <button formAction="/admin/shipping/picking" formMethod="get" formTarget="_blank" className="btn-outline">列印揀貨單</button>
              {ecpay && <button formAction="/admin/shipping/labels" formMethod="get" formTarget="_blank" className="btn-outline">列印託運單</button>}
              <button className="btn-primary">標記已出貨</button>
            </>
          )}
          <a href={`/admin/export/orders?status=${tab === "paid" ? "paid" : "shipment_created"}`} className="btn-outline ml-auto">匯出 CSV</a>
        </div>
        <table className="table">
          <thead><tr><th><SelectAll /></th><th>訂單</th><th>取件人</th><th>門市</th><th>商品</th><th>金額</th>{tab === "created" && <th>寄件代碼</th>}<th>收款時間</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td><input type="checkbox" name="ids" value={o.id} /></td>
                <td><Link href={`/admin/orders/${o.id}`} className="text-brand-dark hover:underline">{o.order_no}</Link></td>
                <td>{o.customer_name}<span className="block text-xs text-gray-500">{o.customer_phone}</span></td>
                <td className="whitespace-nowrap">{STORE_LABEL[o.store_type]} {o.store_name}<span className="block text-xs text-gray-500">{o.store_id}</span></td>
                <td className="max-w-xs text-xs">{o.items}</td>
                <td>{money(o.total)}</td>
                {tab === "created" && <td className="font-mono">{o.tracking_code ?? <span className="text-amber-600">未填</span>}</td>}
                <td className="whitespace-nowrap">{fmtTime(o.paid_at)}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="py-6 text-center text-gray-500">沒有訂單</td></tr>}
          </tbody>
        </table>
      </form>
    </div>
  );
}
