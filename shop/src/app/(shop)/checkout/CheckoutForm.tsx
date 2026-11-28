"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useCartProducts } from "@/components/useCartProducts";
import { money } from "@/lib/format";
import type { StoreType } from "@/lib/types";
import { placeOrder } from "./actions";

type MapForm = { action: string; fields: Record<string, string> };
type Store = { storeType: StoreType; storeId: string; storeName: string; storeAddress: string };
const SAVE_KEY = "kd_checkout_form";
const STORE_NAMES: Record<StoreType, string> = { UNIMARTC2C: "7-ELEVEN", FAMIC2C: "全家" };

export default function CheckoutForm(props: {
  fees: Record<StoreType, number>; freeThreshold: number; paymentHours: number;
  maps: Record<StoreType, MapForm> | null; initialStore: Store | null;
}) {
  const { rows, lines, subtotal, loading } = useCartProducts();
  const [state, action, pending] = useActionState(placeOrder, null);
  const [storeType, setStoreType] = useState<StoreType>(props.initialStore?.storeType ?? "UNIMARTC2C");
  const [store, setStore] = useState<Store | null>(props.initialStore);
  const [info, setInfo] = useState({ name: "", phone: "", email: "", note: "" });
  // 手動輸入門市（未串綠界時）；用受控元件，避免送出失敗後表單被重設
  const [manual, setManual] = useState({ storeId: props.initialStore?.storeId ?? "", storeName: props.initialStore?.storeName ?? "", storeAddress: props.initialStore?.storeAddress ?? "" });
  const mapRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem(SAVE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setInfo(JSON.parse(saved));
  }, []);
  useEffect(() => { sessionStorage.setItem(SAVE_KEY, JSON.stringify(info)); }, [info]);

  if (loading) return <p className="text-gray-500">載入中…</p>;
  if (!lines.length) return <div className="card text-center">購物車是空的，<Link href="/" className="text-brand underline">回首頁</Link></div>;

  const fee = props.freeThreshold > 0 && subtotal >= props.freeThreshold ? 0 : props.fees[storeType];
  const total = subtotal + fee;
  const openMap = (t: StoreType) => {
    setStoreType(t);
    setTimeout(() => {
      const f = mapRef.current!;
      const m = props.maps![t];
      f.action = m.action;
      f.innerHTML = "";
      for (const [k, v] of Object.entries(m.fields)) {
        const i = document.createElement("input"); i.type = "hidden"; i.name = k; i.value = v; f.appendChild(i);
      }
      f.submit();
    });
  };
  const set = (k: keyof typeof info) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setInfo({ ...info, [k]: e.target.value });

  return (
    <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[1fr_340px]">
      <form ref={mapRef} method="post" className="hidden" />
      <form action={action} className="space-y-4">
        <h1 className="text-xl font-bold">結帳</h1>
        <input type="hidden" name="items" value={JSON.stringify(lines)} />

        <section className="card space-y-3">
          <h2 className="font-bold text-brand-dark">1. 取貨門市</h2>
          <div className="flex gap-2">
            {(["UNIMARTC2C", "FAMIC2C"] as StoreType[]).map((t) => (
              <button type="button" key={t} onClick={() => { setStoreType(t); if (store?.storeType !== t) setStore(null); }}
                className={`flex-1 rounded-lg border-2 px-3 py-2 text-sm font-medium ${storeType === t ? "border-brand bg-brand-light text-brand-dark" : "border-gray-200"}`}>
                {STORE_NAMES[t]}　運費 {money(props.fees[t])}
              </button>
            ))}
          </div>
          {props.maps ? (
            <>
              {store && store.storeType === storeType ? (
                <div className="rounded-lg bg-gray-50 p-3 text-sm">
                  <p className="font-medium">{STORE_NAMES[store.storeType]} {store.storeName}（{store.storeId}）</p>
                  <p className="text-gray-500">{store.storeAddress}</p>
                </div>
              ) : <p className="text-sm text-gray-500">尚未選擇門市</p>}
              <button type="button" className="btn-outline" onClick={() => openMap(storeType)}>{store ? "重新選擇門市" : "選擇門市"}（開啟電子地圖）</button>
              <input type="hidden" name="storeType" value={store?.storeType ?? ""} />
              <input type="hidden" name="storeId" value={store?.storeId ?? ""} />
              <input type="hidden" name="storeName" value={store?.storeName ?? ""} />
              <input type="hidden" name="storeAddress" value={store?.storeAddress ?? ""} />
            </>
          ) : (
            <>
              <input type="hidden" name="storeType" value={storeType} />
              <p className="text-sm text-gray-500">
                請先查詢門市店號：
                <a className="text-brand underline" href={storeType === "UNIMARTC2C" ? "https://emap.pcsc.com.tw/" : "https://www.family.com.tw/Marketing/zh/Map"} target="_blank" rel="noreferrer">
                  {STORE_NAMES[storeType]} 門市查詢
                </a>
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label htmlFor="storeId" className="label">門市店號 *</label><input id="storeId" name="storeId" required autoComplete="off" inputMode="numeric" className="input" placeholder="例：123456" value={manual.storeId} onChange={(e) => setManual({ ...manual, storeId: e.target.value })} /></div>
                <div><label htmlFor="storeName" className="label">門市名稱 *</label><input id="storeName" name="storeName" required autoComplete="off" className="input" placeholder="例：康寧門市" value={manual.storeName} onChange={(e) => setManual({ ...manual, storeName: e.target.value })} /></div>
              </div>
              <div><label htmlFor="storeAddress" className="label">門市地址</label><input id="storeAddress" name="storeAddress" autoComplete="off" className="input" value={manual.storeAddress} onChange={(e) => setManual({ ...manual, storeAddress: e.target.value })} /></div>
            </>
          )}
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold text-brand-dark">2. 取件人資料</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="label">取件人姓名 *</label>
              <p id="name-hint" className="mb-1 text-xs text-gray-500">需與證件相符：中文 2–5 字或英文 4–10 字</p>
              <input id="name" name="name" required autoComplete="name" aria-describedby="name-hint" pattern="[\u4e00-\u9fff]{2,5}|[A-Za-z ]{4,10}" className="input" value={info.name} onChange={set("name")} />
              <p className="error-msg">錯誤：請輸入中文 2–5 字或英文 4–10 字的姓名。</p>
            </div>
            <div>
              <label htmlFor="phone" className="label">手機號碼 *</label>
              <p id="phone-hint" className="mb-1 text-xs text-gray-500">09 開頭 10 碼，到店會以簡訊通知</p>
              <input id="phone" name="phone" type="tel" required autoComplete="tel-national" aria-describedby="phone-hint" pattern="09\d{8}" className="input" placeholder="0912345678" value={info.phone} onChange={set("phone")} />
              <p className="error-msg">錯誤：請輸入 09 開頭的 10 碼手機號碼。</p>
            </div>
          </div>
          <div>
            <label htmlFor="email" className="label">Email（接收訂單通知，建議填寫）</label>
            <input id="email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} className="input" value={info.email} onChange={set("email")} />
          </div>
          <div>
            <label htmlFor="note" className="label">備註</label>
            <textarea id="note" name="note" rows={2} className="input" value={info.note} onChange={set("note")} />
          </div>
        </section>

        <section className="card space-y-2 text-sm">
          <h2 className="font-bold text-brand-dark">3. 付款方式：LINE Pay</h2>
          <p className="text-gray-600">送出訂單後會顯示 LINE Pay 付款碼，請於 {props.paymentHours} 小時內掃碼付款並回報交易序號，逾時訂單自動取消。</p>
        </section>

        <label className="flex items-start gap-2 py-1 text-sm">
          <input type="checkbox" name="agree" required className="mt-1 h-5 w-5 accent-brand" />
          <span>我已閱讀並同意 <Link href="/info/notice" target="_blank" className="text-brand underline">購物須知</Link>、<Link href="/info/returns" target="_blank" className="text-brand underline">退換貨政策</Link> 與 <Link href="/info/privacy" target="_blank" className="text-brand underline">隱私權政策</Link></span>
        </label>

        {state?.error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</div>}
        <button className="btn-accent w-full py-3 text-base" disabled={pending}>{pending ? "送出中…" : `送出訂單（${money(total)}）`}</button>
      </form>

      <aside className="card h-fit space-y-3 md:sticky md:top-24">
        <h2 className="font-bold">訂單摘要</h2>
        <ul className="space-y-2 text-sm">
          {rows.map((r) => (
            <li key={r.id} className="flex justify-between gap-2">
              <span className="line-clamp-2">{r.p?.name ?? "已下架商品"} × {r.qty}</span>
              <span className="shrink-0">{r.p ? money(r.p.price * r.qty) : "—"}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-gray-100 pt-3 text-sm">
          <div className="flex justify-between"><span>小計</span><span>{money(subtotal)}</span></div>
          <div className="flex justify-between"><span>運費</span><span>{fee === 0 ? "免運" : money(fee)}</span></div>
          {props.freeThreshold > 0 && fee > 0 && <p className="text-xs text-accent">再買 {money(props.freeThreshold - subtotal)} 即可免運</p>}
          <div className="flex justify-between pt-2 text-lg font-bold"><span>總計</span><span className="text-accent">{money(total)}</span></div>
        </div>
      </aside>
    </div>
  );
}
