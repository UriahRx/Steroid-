import "server-only";
import { all, run } from "./db";

export const DEFAULT_SETTINGS = {
  shop_name: "康速得藥局",
  announcement: "",
  shipping_fee_UNIMARTC2C: "60",
  shipping_fee_FAMIC2C: "60",
  free_shipping_threshold: "1000",
  payment_hours: "24",
  linepay_qr_path: "",
  sender_name: "",
  sender_phone: "",
  shop_phone: "",
  shop_address: "",
  shop_hours: "",
  purchase_notice:
    "・本站販售商品為食品／保健食品，非藥品，不具治療疾病之效果。\n・下單後請於付款期限內以 LINE Pay 掃碼付款並回報交易序號，逾時訂單將自動取消。\n・確認收款後約 1–3 個工作天出貨至您選擇的超商門市。",
  return_policy:
    "依消費者保護法，您享有商品到貨後 7 日猶豫期。食品類商品拆封後恕不退換，瑕疵品請於取貨後 7 日內聯繫我們。",
  privacy_policy:
    "我們僅為處理訂單、出貨與客服之目的蒐集您的姓名、手機、Email 與取貨門市，不會提供予第三方（物流業者除外）。如需查詢或刪除個人資料，請聯繫本店。",
};
export type SettingKey = keyof typeof DEFAULT_SETTINGS;
export type Settings = Record<SettingKey, string>;

export async function getSettings(): Promise<Settings> {
  const rows = await all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const s: Settings = { ...DEFAULT_SETTINGS };
  for (const r of rows) if (r.key in s) s[r.key as SettingKey] = r.value;
  return s;
}

export async function setSetting(key: string, value: string) {
  await run("INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);
}

export async function getSecret(key: string): Promise<string | undefined> {
  const r = (await all<{ value: string }>("SELECT value FROM settings WHERE key = ?", key))[0];
  return r?.value;
}
