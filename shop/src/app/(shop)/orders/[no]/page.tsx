import Link from "next/link";
import ClearCart from "@/components/ClearCart";
import Flash from "@/components/Flash";
import { fmtTime, money, STATUS_COLOR, STATUS_LABEL, STORE_LABEL } from "@/lib/format";
import { expireOrders, getItems, getOrderForCustomer, getShipment } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import type { OrderStatus } from "@/lib/types";
import { reportPaymentAction } from "./actions";

export const metadata = { title: "訂單資訊", robots: { index: false } };

const STEPS: OrderStatus[] = ["pending_payment", "payment_reported", "paid", "shipped", "arrived", "completed"];

export default async function OrderPage({ params, searchParams }: {
  params: Promise<{ no: string }>; searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { no } = await params;
  const sp = await searchParams;
  await expireOrders();
  const o = await getOrderForCustomer(no, sp.t || "");
  if (!o)
    return <div className="card mx-auto max-w-md text-center">查無訂單，請至 <Link className="text-brand underline" href="/lookup">訂單查詢</Link></div>;
  const items = await getItems(o.id);
  const ship = await getShipment(o.id);
  const s = await getSettings();
  const stepStatus = o.status === "shipment_created" ? "paid" : o.status;
  const stepIdx = STEPS.indexOf(stepStatus);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {sp.new && <ClearCart />}
      <Flash msg={sp.msg} err={sp.err} />
      <div className="card flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm text-gray-500">訂單編號</p>
          <p className="text-xl font-bold tracking-wider">{o.order_no}</p>
        </div>
        <span className={`badge px-3 py-1 text-sm ${STATUS_COLOR[o.status]}`}>{STATUS_LABEL[o.status]}</span>
      </div>

      {stepIdx >= 0 && (
        <ol className="flex text-xs">
          {STEPS.map((st, i) => (
            <li key={st} className={`flex-1 border-t-4 pt-1 text-center ${i <= stepIdx ? "border-brand text-brand-dark font-medium" : "border-gray-200 text-gray-400"}`}>{STATUS_LABEL[st]}</li>
          ))}
        </ol>
      )}

      {o.status === "pending_payment" && (
        <section className="card space-y-4 border-2 border-accent">
          <h2 className="text-lg font-bold text-accent">請以 LINE Pay 付款</h2>
          {o.payment_reject_reason && (
            <p className="rounded bg-red-50 p-2 text-sm text-red-700">上次回報未通過：{o.payment_reject_reason}，請確認後重新回報。</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col items-center gap-2">
              {s.linepay_qr_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.linepay_qr_path} alt="LINE Pay 付款碼" className="w-56 rounded-lg border" />
              ) : <div className="flex h-56 w-56 items-center justify-center rounded-lg bg-gray-100 text-sm text-gray-500">店家尚未設定付款碼</div>}
              <p className="text-xs text-gray-500">手機用戶可截圖後於 LINE Pay 選擇「掃描 → 相簿」</p>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-gray-500">應付金額（請輸入完全相同金額）</p>
                <p className="text-3xl font-bold text-accent">{money(o.total)}</p>
              </div>
              <div>
                <p className="text-gray-500">付款期限</p>
                <p className="font-medium">{fmtTime(o.expires_at)}</p>
              </div>
              <ol className="list-decimal space-y-1 pl-5 text-gray-600">
                <li>開啟 LINE Pay 掃描左方付款碼</li>
                <li>輸入金額 <b>{o.total}</b> 元並付款</li>
                <li>在付款明細找到「交易序號」，填入下方送出</li>
              </ol>
            </div>
          </div>
          <form action={reportPaymentAction} className="flex flex-col gap-2 sm:flex-row">
            <input type="hidden" name="no" value={o.order_no} />
            <input type="hidden" name="t" value={o.access_token} />
            <input name="ref" required aria-label="LINE Pay 交易序號" placeholder="LINE Pay 交易序號（完整或末 5 碼）" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} pattern="[A-Za-z0-9]{4,30}" className="input flex-1" />
            <button className="btn-accent">我已付款，送出</button>
          </form>
        </section>
      )}

      {o.status === "payment_reported" && (
        <section className="card bg-orange-50 text-sm">
          已收到您的付款回報（交易序號：{o.payment_ref}），店家確認款項後將安排出貨。
        </section>
      )}
      {o.status === "cancelled" && (
        <section className="card bg-gray-100 text-sm">此訂單已取消：{o.cancel_reason}</section>
      )}

      <section className="card space-y-2 text-sm">
        <h2 className="font-bold text-brand-dark">取貨資訊</h2>
        <p>取件人：{o.customer_name}　{o.customer_phone}</p>
        <p>門市：{STORE_LABEL[o.store_type]} {o.store_name}（{o.store_id}）</p>
        {o.store_address && <p className="text-gray-500">{o.store_address}</p>}
        {ship?.tracking_code && <p>物流編號：<b>{ship.tracking_code}</b></p>}
        {ship?.status_msg && <p>物流狀態：{ship.status_msg}</p>}
      </section>

      <section className="card text-sm">
        <h2 className="mb-2 font-bold text-brand-dark">訂單內容</h2>
        <ul className="divide-y divide-gray-100">
          {items.map((it) => (
            <li key={it.id} className="flex justify-between py-2"><span>{it.name} × {it.qty}</span><span>{money(it.price * it.qty)}</span></li>
          ))}
        </ul>
        <div className="mt-2 space-y-1 border-t border-gray-200 pt-2">
          <div className="flex justify-between"><span>小計</span><span>{money(o.subtotal)}</span></div>
          <div className="flex justify-between"><span>運費</span><span>{o.shipping_fee ? money(o.shipping_fee) : "免運"}</span></div>
          <div className="flex justify-between text-base font-bold"><span>總計</span><span className="text-accent">{money(o.total)}</span></div>
        </div>
        <p className="mt-3 text-xs text-gray-500">下單時間：{fmtTime(o.created_at)}　請收藏此頁網址，或以訂單編號＋手機至「訂單查詢」查看。</p>
      </section>
    </div>
  );
}
