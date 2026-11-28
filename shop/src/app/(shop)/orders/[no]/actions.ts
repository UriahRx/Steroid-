"use server";
import { redirect } from "next/navigation";
import { getOrderForCustomer, OrderError, reportPayment } from "@/lib/orders";

export async function reportPaymentAction(fd: FormData) {
  const no = String(fd.get("no") || "");
  const t = String(fd.get("t") || "");
  const base = `/orders/${encodeURIComponent(no)}?t=${encodeURIComponent(t)}`;
  const o = await getOrderForCustomer(no, t);
  if (!o) redirect("/lookup");
  let err = "";
  try { await reportPayment(o, String(fd.get("ref") || "")); }
  catch (e) { err = e instanceof OrderError ? e.message : "系統忙碌，請稍後再試"; }
  redirect(err ? `${base}&err=${encodeURIComponent(err)}` : `${base}&msg=${encodeURIComponent("已收到您的付款回報，我們確認後會盡快出貨")}`);
}
