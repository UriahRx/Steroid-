import type { OrderStatus, StoreType } from "./types";

export const money = (n: number) => "NT$" + n.toLocaleString("zh-TW");

export function fmtTime(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("zh-TW", {
    timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  });
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "待付款",
  payment_reported: "付款待確認",
  paid: "待出貨",
  shipment_created: "已建物流單",
  shipped: "已出貨",
  arrived: "已到店",
  completed: "已完成",
  cancelled: "已取消",
  returned: "退回／未取",
};

export const STATUS_COLOR: Record<OrderStatus, string> = {
  pending_payment: "bg-amber-100 text-amber-800",
  payment_reported: "bg-orange-100 text-orange-800",
  paid: "bg-teal-100 text-teal-800",
  shipment_created: "bg-sky-100 text-sky-800",
  shipped: "bg-blue-100 text-blue-800",
  arrived: "bg-indigo-100 text-indigo-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-gray-200 text-gray-600",
  returned: "bg-red-100 text-red-700",
};

export const STORE_LABEL: Record<StoreType, string> = {
  UNIMARTC2C: "7-ELEVEN",
  FAMIC2C: "全家",
};
