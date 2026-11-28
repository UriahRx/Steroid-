import "server-only";
import crypto from "node:crypto";
import type { Order, StoreType } from "./types";

/**
 * 綠界科技 物流 API（超商店到店 C2C）
 * 需設定環境變數：ECPAY_MERCHANT_ID / ECPAY_HASH_KEY / ECPAY_HASH_IV / ECPAY_MODE(stage|prod) / PUBLIC_BASE_URL
 */
export function ecpayConfig() {
  const merchantId = process.env.ECPAY_MERCHANT_ID || "";
  const hashKey = process.env.ECPAY_HASH_KEY || "";
  const hashIV = process.env.ECPAY_HASH_IV || "";
  const base = process.env.ECPAY_MODE === "prod" ? "https://logistics.ecpay.com.tw" : "https://logistics-stage.ecpay.com.tw";
  const publicUrl = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
  return { merchantId, hashKey, hashIV, base, publicUrl, enabled: !!(merchantId && hashKey && hashIV && publicUrl) };
}
export const ecpayEnabled = () => ecpayConfig().enabled;

/** 綠界 CheckMacValue（物流使用 MD5） */
export function checkMacValue(params: Record<string, string>, hashKey: string, hashIV: string): string {
  const keys = Object.keys(params).filter((k) => k !== "CheckMacValue")
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
  const raw = `HashKey=${hashKey}&${keys.map((k) => `${k}=${params[k]}`).join("&")}&HashIV=${hashIV}`;
  // 模擬 .NET / PHP urlencode：空白轉 +，~ 與 ' 需編碼，- _ . ! * ( ) 不編碼
  const encoded = encodeURIComponent(raw)
    .replace(/%20/g, "+").replace(/~/g, "%7e").replace(/'/g, "%27")
    .toLowerCase();
  return crypto.createHash("md5").update(encoded).digest("hex").toUpperCase();
}

export function verifyMac(params: Record<string, string>): boolean {
  const { hashKey, hashIV } = ecpayConfig();
  if (!params.CheckMacValue) return false;
  return checkMacValue(params, hashKey, hashIV) === params.CheckMacValue.toUpperCase();
}

/** 前台「選擇門市」用：瀏覽器以 POST 表單送往綠界電子地圖 */
export function mapForm(subType: StoreType, isMobile: boolean) {
  const c = ecpayConfig();
  return {
    action: `${c.base}/Express/map`,
    fields: {
      MerchantID: c.merchantId,
      LogisticsType: "CVS",
      LogisticsSubType: subType,
      IsCollection: "N",
      ServerReplyURL: `${c.publicUrl}/api/ecpay/map-reply`,
      ExtraData: subType,
      Device: isMobile ? "1" : "0",
    },
  };
}

function tpeDate(d = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).formatToParts(d);
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${v("year")}/${v("month")}/${v("day")} ${v("hour") === "24" ? "00" : v("hour")}:${v("minute")}:${v("second")}`;
}

function parseKV(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of new URLSearchParams(s)) out[k] = v;
  return out;
}

export interface CreatedShipment { logisticsId: string; paymentNo: string; validationNo: string }

/** 建立超商店到店物流單 */
export async function createShipment(order: Order, sender: { name: string; phone: string }, goodsName: string): Promise<CreatedShipment> {
  const c = ecpayConfig();
  const params: Record<string, string> = {
    MerchantID: c.merchantId,
    MerchantTradeNo: order.order_no,
    MerchantTradeDate: tpeDate(),
    LogisticsType: "CVS",
    LogisticsSubType: order.store_type,
    GoodsAmount: String(Math.min(Math.max(order.total, 1), 20000)),
    GoodsName: goodsName.replace(/[^一-鿿A-Za-z0-9 ]/g, "").slice(0, 25) || "商品",
    SenderName: sender.name,
    SenderCellPhone: sender.phone,
    ReceiverName: order.customer_name,
    ReceiverCellPhone: order.customer_phone,
    ReceiverStoreID: order.store_id,
    IsCollection: "N",
    ServerReplyURL: `${c.publicUrl}/api/ecpay/logistics-notify`,
  };
  params.CheckMacValue = checkMacValue(params, c.hashKey, c.hashIV);
  const res = await fetch(`${c.base}/Express/Create`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params).toString(),
  });
  const text = await res.text();
  const bar = text.indexOf("|");
  if (bar < 0 || text.slice(0, bar) !== "1") throw new Error(`綠界建單失敗：${text.slice(bar + 1) || text}`);
  const kv = parseKV(text.slice(bar + 1));
  return { logisticsId: kv.AllPayLogisticsID, paymentNo: kv.CVSPaymentNo, validationNo: kv.CVSValidationNo ?? "" };
}

/** 批次列印託運單：回傳瀏覽器要 POST 的表單 */
export function printForm(storeType: StoreType, rows: { logisticsId: string; paymentNo: string; validationNo: string }[]) {
  const c = ecpayConfig();
  const fields: Record<string, string> = {
    MerchantID: c.merchantId,
    AllPayLogisticsID: rows.map((r) => r.logisticsId).join(","),
    CVSPaymentNo: rows.map((r) => r.paymentNo).join(","),
  };
  let action: string;
  if (storeType === "UNIMARTC2C") {
    fields.CVSValidationNo = rows.map((r) => r.validationNo).join(",");
    action = `${c.base}/Express/PrintUniMartC2COrderInfo`;
  } else {
    action = `${c.base}/Express/PrintFAMIC2COrderInfo`;
  }
  fields.CheckMacValue = checkMacValue(fields, c.hashKey, c.hashIV);
  return { action, fields };
}

/**
 * 物流狀態碼對應（依綠界文件常見代碼整理，上線前請以綠界最新文件核對）
 * 到店：7-11 2073、全家 3018；已取貨：7-11 2067、全家 3022；退回：7-11 2074、全家 3020
 */
export function mapLogisticsStatus(code: string): "arrived" | "completed" | "returned" | null {
  if (["2073", "3018"].includes(code)) return "arrived";
  if (["2067", "3022"].includes(code)) return "completed";
  if (["2074", "3020"].includes(code)) return "returned";
  return null;
}
