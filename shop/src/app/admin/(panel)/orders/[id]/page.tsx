import { notFound } from "next/navigation";
import ConfirmButton from "@/components/ConfirmButton";
import Flash from "@/components/Flash";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { fmtTime, money, STATUS_COLOR, STATUS_LABEL, STORE_LABEL } from "@/lib/format";
import { getItems, getOrder, getShipment } from "@/lib/orders";
import {
  cancelOrderAction, completedAction, confirmPaymentAction, noteAction, rejectPaymentAction,
  returnedAction, shippedAction, trackingAction,
} from "../actions";

export default async function OrderDetail({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const admin = user.role === "admin";
  const { id } = await params;
  const sp = await searchParams;
  const o = await getOrder(Number(id));
  if (!o) notFound();
  const items = await getItems(o.id);
  const ship = await getShipment(o.id);
  const logs = await all<{ id: number; username: string; action: string; detail: string | null; created_at: string }>(
    "SELECT * FROM audit_logs WHERE target = ? ORDER BY id DESC", o.order_no);
  const hidden = <input type="hidden" name="id" value={o.id} />;

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">訂單 {o.order_no}</h1>
        <span className={`badge px-3 py-1 text-sm ${STATUS_COLOR[o.status]}`}>{STATUS_LABEL[o.status]}</span>
      </div>
      <Flash msg={sp.msg} err={sp.err} />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card space-y-1 text-sm">
          <h2 className="mb-1 font-bold">顧客／取貨</h2>
          <p>{o.customer_name}　{o.customer_phone}</p>
          <p>{o.customer_email || "（未填 Email）"}</p>
          <p>{STORE_LABEL[o.store_type]} {o.store_name}（店號 {o.store_id}）</p>
          <p className="text-gray-500">{o.store_address}</p>
          {o.note && <p className="mt-2 rounded bg-yellow-50 p-2">顧客備註：{o.note}</p>}
        </section>
        <section className="card space-y-1 text-sm">
          <h2 className="mb-1 font-bold">付款</h2>
          <p>應付：<b className="text-accent">{money(o.total)}</b>（商品 {money(o.subtotal)}＋運費 {money(o.shipping_fee)}）</p>
          <p>付款期限：{fmtTime(o.expires_at)}</p>
          <p>顧客回報序號：<b>{o.payment_ref ?? "—"}</b>　{o.payment_reported_at && fmtTime(o.payment_reported_at)}</p>
          {o.payment_reject_reason && <p className="text-red-600">退回原因：{o.payment_reject_reason}</p>}
          <p>確認收款：{fmtTime(o.paid_at)}</p>
          {admin && ["payment_reported", "pending_payment"].includes(o.status) && (
            <div className="space-y-2 pt-2">
              <form action={confirmPaymentAction}>{hidden}
                <ConfirmButton message={`確認已在 LINE Pay 商家後台收到 ${money(o.total)}？`} className="btn-primary w-full">確認已收款</ConfirmButton>
              </form>
              {o.status === "payment_reported" && (
                <form action={rejectPaymentAction} className="flex gap-2">{hidden}
                  <input name="reason" placeholder="退回原因（例：查無此序號／金額不符）" className="input flex-1" />
                  <button className="btn-outline">退回</button>
                </form>
              )}
            </div>
          )}
        </section>
      </div>

      <section className="card text-sm">
        <h2 className="mb-2 font-bold">商品</h2>
        <table className="table">
          <thead><tr><th>品名</th><th>SKU</th><th>單價</th><th>數量</th><th>小計</th></tr></thead>
          <tbody>{items.map((it) => (
            <tr key={it.id}><td>{it.name}</td><td>{it.sku ?? ""}</td><td>{money(it.price)}</td><td>{it.qty}</td><td>{money(it.price * it.qty)}</td></tr>
          ))}</tbody>
        </table>
      </section>

      <section className="card space-y-2 text-sm">
        <h2 className="font-bold">物流</h2>
        {ship ? (
          <>
            <p>方式：{ship.provider === "ecpay" ? "綠界店到店" : "手動出貨"}　建立：{fmtTime(ship.created_at)}</p>
            {ship.logistics_id && <p>綠界物流編號：{ship.logistics_id}　寄貨編號：{ship.payment_no}{ship.validation_no && `-${ship.validation_no}`}</p>}
            {ship.status_msg && <p>最新狀態：{ship.status_msg}（{ship.status_code}）</p>}
            <form action={trackingAction} className="flex gap-2">{hidden}
              <input name="tracking_code" defaultValue={ship.tracking_code ?? ""} placeholder="寄件代碼／物流編號" className="input flex-1" />
              <button className="btn-outline">更新</button>
            </form>
          </>
        ) : <p className="text-gray-500">尚未建立物流單（請至出貨工作台）</p>}
        <div className="flex flex-wrap gap-2 pt-2">
          {o.status === "shipment_created" && <form action={shippedAction}>{hidden}<button className="btn-primary">標記已出貨</button></form>}
          {["shipped", "arrived"].includes(o.status) && <form action={completedAction}>{hidden}<button className="btn-primary">標記已取貨完成</button></form>}
          {admin && ["shipped", "arrived"].includes(o.status) && (
            <form action={returnedAction} className="flex items-center gap-2">{hidden}
              <label className="flex items-center gap-1"><input type="checkbox" name="restock" defaultChecked />退回商品回補庫存</label>
              <ConfirmButton message="標記為退回／未取？" className="btn-danger">標記退回</ConfirmButton>
            </form>
          )}
        </div>
      </section>

      <section className="card space-y-2 text-sm">
        <h2 className="font-bold">內部備註（顧客看不到）</h2>
        <form action={noteAction} className="space-y-2">{hidden}
          <textarea name="internal_note" rows={2} defaultValue={o.internal_note} className="input" />
          <button className="btn-outline btn-sm">儲存備註</button>
        </form>
      </section>

      {admin && ["pending_payment", "payment_reported", "paid", "shipment_created"].includes(o.status) && (
        <form action={cancelOrderAction} className="card flex flex-wrap items-center gap-2 text-sm">{hidden}
          <input name="reason" placeholder="取消原因" className="input flex-1" />
          <ConfirmButton message={o.paid_at ? "此訂單已付款，取消後需自行退款。確定取消？" : "確定取消訂單？"} className="btn-danger">取消訂單</ConfirmButton>
        </form>
      )}

      <section className="card text-sm">
        <h2 className="mb-2 font-bold">處理紀錄</h2>
        <ul className="space-y-1">
          <li className="text-gray-500">{fmtTime(o.created_at)}　顧客下單</li>
          {logs.map((l) => <li key={l.id}>{fmtTime(l.created_at)}　{l.username}　{l.action}{l.detail ? `　${l.detail}` : ""}</li>)}
        </ul>
      </section>
    </div>
  );
}
