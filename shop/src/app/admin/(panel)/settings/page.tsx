import Flash from "@/components/Flash";
import ImageInput from "@/components/ImageInput";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { ecpayConfig } from "@/lib/ecpay";
import { back, str } from "@/lib/nav";
import { DEFAULT_SETTINGS, getSettings, setSetting, type SettingKey } from "@/lib/settings";
import { deleteImage, saveImage } from "@/lib/uploads";

async function save(fd: FormData) {
  "use server";
  const user = await requireUser("admin");
  for (const k of Object.keys(DEFAULT_SETTINGS) as SettingKey[]) {
    if (k === "linepay_qr_path") continue;
    if (fd.has(k)) await setSetting(k, str(fd, k));
  }
  const sn = str(fd, "sender_name");
  if (sn && !/^([一-鿿]{2,5}|[A-Za-z ]{4,10})$/.test(sn)) back("/admin/settings", { err: "寄件人姓名需為中文 2–5 字或英文 4–10 字" });
  const qr = fd.get("linepay_qr");
  if (qr instanceof File && qr.size > 0) {
    let p = "";
    try { p = await saveImage(qr); } catch (e) { back("/admin/settings", { err: (e as Error).message }); }
    const old = (await getSettings()).linepay_qr_path;
    if (old) await deleteImage(old);
    await setSetting("linepay_qr_path", p);
  }
  await audit(user, "settings.update", "settings");
  back("/admin/settings", { msg: "已儲存設定" });
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const s = await getSettings();
  const ec = ecpayConfig();
  const field = (k: SettingKey, label: string, opts: { type?: string; rows?: number; hint?: string } = {}) => (
    <div>
      <label className="label">{label}</label>
      {opts.rows ? <textarea name={k} rows={opts.rows} defaultValue={s[k]} className="input" />
        : <input name={k} type={opts.type ?? "text"} defaultValue={s[k]} className="input" />}
      {opts.hint && <p className="mt-1 text-xs text-gray-500">{opts.hint}</p>}
    </div>
  );
  return (
    <form action={save} className="max-w-3xl space-y-4">
      <h1 className="text-xl font-bold">商店設定</h1>
      <Flash msg={sp.msg} err={sp.err} />
      <section className="card grid gap-3 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">基本資訊</h2>
        {field("shop_name", "商店名稱")}
        {field("shop_phone", "客服電話")}
        {field("shop_address", "地址")}
        {field("shop_hours", "營業時間")}
        <div className="sm:col-span-2">{field("announcement", "頂部公告（留空不顯示）")}</div>
      </section>
      <section className="card grid gap-3 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">付款（LINE Pay）</h2>
        <div>
          <label className="label">LINE Pay 商家收款碼圖片</label>
          <ImageInput name="linepay_qr" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.linepay_qr_path && <img src={s.linepay_qr_path} alt="QR" className="mt-2 w-40 rounded border" />}
        </div>
        {field("payment_hours", "付款期限（小時）", { type: "number", hint: "逾時未付款的訂單自動取消並釋放庫存" })}
      </section>
      <section className="card grid gap-3 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">運費與物流</h2>
        {field("shipping_fee_UNIMARTC2C", "7-ELEVEN 運費", { type: "number" })}
        {field("shipping_fee_FAMIC2C", "全家 運費", { type: "number" })}
        {field("free_shipping_threshold", "免運門檻（0 = 不提供免運）", { type: "number" })}
        <div />
        {field("sender_name", "寄件人姓名（綠界建單用）", { hint: "中文 2–5 字或英文 4–10 字" })}
        {field("sender_phone", "寄件人手機")}
        <p className="text-xs text-gray-500 sm:col-span-2">
          綠界物流：{ec.enabled ? <span className="text-green-700">已啟用（{process.env.ECPAY_MODE === "prod" ? "正式" : "測試"}環境，特店 {ec.merchantId}）</span> : <span className="text-amber-700">未設定，於伺服器環境變數 ECPAY_* 與 PUBLIC_BASE_URL 設定後啟用</span>}
        </p>
      </section>
      <section className="card space-y-3">
        <h2 className="font-bold">前台說明頁</h2>
        {field("purchase_notice", "購物須知", { rows: 5 })}
        {field("return_policy", "退換貨政策", { rows: 4 })}
        {field("privacy_policy", "隱私權政策", { rows: 4 })}
      </section>
      <div className="sticky bottom-0 flex justify-end border-t bg-gray-50/95 py-3"><button className="btn-primary px-8">儲存設定</button></div>
    </form>
  );
}
