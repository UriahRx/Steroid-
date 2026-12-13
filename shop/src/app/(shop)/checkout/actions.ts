"use server";
import { redirect } from "next/navigation";
import { createOrder, OrderError } from "@/lib/orders";
import type { StoreType } from "@/lib/types";

export async function placeOrder(_prev: { error?: string } | null, fd: FormData): Promise<{ error?: string }> {
  if (fd.get("agree") !== "on") return { error: "請勾選同意購物須知與隱私權政策" };
  let items: { id: number; qty: number }[] = [];
  try { items = JSON.parse(String(fd.get("items") || "[]")); } catch { /* empty */ }
  let dest: string;
  try {
    const o = await createOrder({
      items,
      name: String(fd.get("name") || ""),
      phone: String(fd.get("phone") || ""),
      email: String(fd.get("email") || ""),
      storeType: String(fd.get("storeType") || "") as StoreType,
      storeId: String(fd.get("storeId") || ""),
      storeName: String(fd.get("storeName") || ""),
      storeAddress: String(fd.get("storeAddress") || ""),
      note: String(fd.get("note") || ""),
    });
    dest = `/orders/${o.order_no}?t=${o.access_token}&new=1`;
  } catch (e) {
    if (e instanceof OrderError) return { error: e.message };
    console.error(e);
    return { error: "系統忙碌，請稍後再試" };
  }
  redirect(dest);
}
