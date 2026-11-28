import Link from "next/link";
import ConfirmButton from "@/components/ConfirmButton";
import Flash from "@/components/Flash";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { fmtTime, money } from "@/lib/format";
import type { Order } from "@/lib/types";
import { confirmPaymentAction, rejectPaymentAction } from "../orders/actions";

export default async function Payments({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const reported = await all<Order>("SELECT * FROM orders WHERE status = 'payment_reported' ORDER BY payment_reported_at");
  const pending = await all<Order>("SELECT * FROM orders WHERE status = 'pending_payment' ORDER BY created_at DESC");
  const amountCount = new Map<number, number>();
  for (const o of [...reported, ...pending]) amountCount.set(o.total, (amountCount.get(o.total) ?? 0) + 1);
  const day = sp.day || new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
  const start = new Date(`${day}T00:00:00+08:00`).toISOString();
  const end = new Date(new Date(`${day}T00:00:00+08:00`).getTime() + 86400_000).toISOString();
  const confirmed = await all<Order & { by: string }>(
    "SELECT o.*, u.username by FROM orders o LEFT JOIN users u ON u.id = o.paid_by WHERE paid_at >= ? AND paid_at < ? ORDER BY paid_at", start, end);
  const sum = confirmed.reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">付款對帳</h1>
      <Flash msg={sp.msg} err={sp.err} />
      <p className="rounded-lg bg-brand-light p-3 text-sm text-brand-dark">
        流程：開啟 LINE Pay 商家後台 → 依「交易序號＋金額＋時間」逐筆核對 → 按「確認收款」。
        標示 <span className="badge bg-red-100 text-red-700">同金額</span> 的訂單務必核對序號，避免張冠李戴。
      </p>

      <section className="card overflow-x-auto p-0">
        <h2 className="p-3 font-bold">待確認（{reported.length}）</h2>
        <table className="table">
          <thead><tr><th>訂單</th><th>顧客</th><th>金額</th><th>回報序號</th><th>回報時間</th><th>操作</th></tr></thead>
          <tbody>
            {reported.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/admin/orders/${o.id}`} className="text-brand-dark hover:underline">{o.order_no}</Link></td>
                <td>{o.customer_name}<span className="block text-xs text-gray-500">{o.customer_phone}</span></td>
                <td className="font-bold">{money(o.total)}{(amountCount.get(o.total) ?? 0) > 1 && <span className="badge ml-1 bg-red-100 text-red-700">同金額</span>}</td>
                <td className="font-mono">{o.payment_ref}</td>
                <td className="whitespace-nowrap">{fmtTime(o.payment_reported_at)}</td>
                <td className="space-y-1">
                  <form action={confirmPaymentAction}>
                    <input type="hidden" name="id" value={o.id} /><input type="hidden" name="return" value="/admin/payments" />
                    <ConfirmButton message={`確認收到 ${money(o.total)}（序號 ${o.payment_ref}）？`} className="btn-primary btn-sm w-full">確認收款</ConfirmButton>
                  </form>
                  <form action={rejectPaymentAction} className="flex gap-1">
                    <input type="hidden" name="id" value={o.id} /><input type="hidden" name="return" value="/admin/payments" />
                    <input name="reason" placeholder="退回原因" className="input py-1 text-xs" />
                    <button className="btn-outline btn-sm">退回</button>
                  </form>
                </td>
              </tr>
            ))}
            {!reported.length && <tr><td colSpan={6} className="py-6 text-center text-gray-500">目前沒有待確認的付款</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="card overflow-x-auto p-0">
        <h2 className="p-3 font-bold">待付款（顧客尚未回報，{pending.length}）</h2>
        <p className="px-3 pb-2 text-xs text-gray-500">若 LINE Pay 後台已有款項但顧客忘了回報，可進入訂單直接「確認已收款」。</p>
        <table className="table">
          <thead><tr><th>訂單</th><th>顧客</th><th>金額</th><th>下單</th><th>付款期限</th></tr></thead>
          <tbody>
            {pending.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/admin/orders/${o.id}`} className="text-brand-dark hover:underline">{o.order_no}</Link></td>
                <td>{o.customer_name} {o.customer_phone}</td>
                <td>{money(o.total)}{(amountCount.get(o.total) ?? 0) > 1 && <span className="badge ml-1 bg-red-100 text-red-700">同金額</span>}</td>
                <td className="whitespace-nowrap">{fmtTime(o.created_at)}</td>
                <td className="whitespace-nowrap">{fmtTime(o.expires_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card overflow-x-auto p-0">
        <form className="flex flex-wrap items-center gap-2 p-3">
          <h2 className="font-bold">每日對帳表</h2>
          <input type="date" name="day" defaultValue={day} className="input w-40" />
          <button className="btn-outline btn-sm">查詢</button>
          <span className="ml-auto text-sm">共 {confirmed.length} 筆，合計 <b className="text-accent">{money(sum)}</b></span>
        </form>
        <table className="table">
          <thead><tr><th>確認時間</th><th>訂單</th><th>金額</th><th>LINE Pay 序號</th><th>確認人</th></tr></thead>
          <tbody>{confirmed.map((o) => (
            <tr key={o.id}><td>{fmtTime(o.paid_at)}</td><td>{o.order_no}</td><td>{money(o.total)}</td><td className="font-mono">{o.payment_ref ?? "（未回報）"}</td><td>{o.by}</td></tr>
          ))}</tbody>
        </table>
      </section>
    </div>
  );
}
