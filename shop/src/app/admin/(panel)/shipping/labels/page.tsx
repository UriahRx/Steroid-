import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { ecpayEnabled, printForm } from "@/lib/ecpay";
import { STORE_LABEL } from "@/lib/format";
import type { StoreType } from "@/lib/types";
import PostForm from "@/components/PostForm";

export default async function Labels({ searchParams }: { searchParams: Promise<{ ids?: string | string[] }> }) {
  await requireUser();
  if (!ecpayEnabled()) return <p>尚未設定綠界物流</p>;
  const sp = await searchParams;
  const ids = (Array.isArray(sp.ids) ? sp.ids : sp.ids ? [sp.ids] : []).map(Number).filter(Boolean);
  if (!ids.length) return <p>請先勾選訂單</p>;
  const rows = await all<{ store_type: StoreType; logistics_id: string; payment_no: string; validation_no: string }>(
    `SELECT o.store_type, s.logistics_id, s.payment_no, s.validation_no FROM orders o JOIN shipments s ON s.order_id = o.id
     WHERE s.provider = 'ecpay' AND o.id IN (${ids.map(() => "?").join(",")})`, ...ids);
  const groups = (["UNIMARTC2C", "FAMIC2C"] as StoreType[])
    .map((t) => ({ t, rows: rows.filter((r) => r.store_type === t) }))
    .filter((g) => g.rows.length);
  if (!groups.length) return <p>勾選的訂單沒有綠界物流單</p>;
  return (
    <div className="max-w-md space-y-3">
      <h1 className="text-xl font-bold">列印託運單</h1>
      <p className="text-sm text-gray-600">7-ELEVEN 與全家的託運單需分開列印。</p>
      {groups.map((g) => {
        const f = printForm(g.t, g.rows.map((r) => ({ logisticsId: r.logistics_id, paymentNo: r.payment_no, validationNo: r.validation_no ?? "" })));
        return <PostForm key={g.t} action={f.action} fields={f.fields} label={`列印 ${STORE_LABEL[g.t]} 託運單（${g.rows.length} 張）`} auto={groups.length === 1} />;
      })}
    </div>
  );
}
