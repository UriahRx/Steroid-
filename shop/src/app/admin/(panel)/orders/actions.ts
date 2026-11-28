"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { back, int, str } from "@/lib/nav";
import {
  cancelOrder, confirmPayment, getOrder, markCompleted, markReturned, markShipped, OrderError,
  rejectPayment, setInternalNote, setTrackingCode,
} from "@/lib/orders";

function ret(fd: FormData, fallback: string) {
  const r = str(fd, "return");
  return r.startsWith("/admin") ? r : fallback;
}

async function run(fd: FormData, adminOnly: boolean, fn: (o: NonNullable<Awaited<ReturnType<typeof getOrder>>>, u: Awaited<ReturnType<typeof requireUser>>) => Promise<string>) {
  const user = await requireUser(adminOnly ? "admin" : undefined);
  const o = await getOrder(int(fd, "id") ?? 0);
  const path = ret(fd, o ? `/admin/orders/${o.id}` : "/admin/orders");
  if (!o) back(path, { err: "查無訂單" });
  let msg = "", err = "";
  try { msg = await fn(o, user); } catch (e) { err = e instanceof OrderError ? e.message : "操作失敗"; if (!(e instanceof OrderError)) console.error(e); }
  revalidatePath("/admin", "layout");
  back(path, err ? { err } : { msg });
}

export async function confirmPaymentAction(fd: FormData) {
  await run(fd, true, async (o, u) => { await confirmPayment(o, u); return `${o.order_no} 已確認收款`; });
}
export async function rejectPaymentAction(fd: FormData) {
  await run(fd, true, async (o, u) => { await rejectPayment(o, u, str(fd, "reason")); return `${o.order_no} 已退回，請顧客重新回報`; });
}
export async function cancelOrderAction(fd: FormData) {
  await run(fd, true, async (o, u) => { await cancelOrder(o, u, str(fd, "reason")); return `${o.order_no} 已取消並回補庫存${o.paid_at ? "，請記得處理退款" : ""}`; });
}
export async function noteAction(fd: FormData) {
  await run(fd, false, async (o, u) => { await setInternalNote(o, u, str(fd, "internal_note")); return "已儲存備註"; });
}
export async function trackingAction(fd: FormData) {
  await run(fd, false, async (o, u) => { await setTrackingCode(o, u, str(fd, "tracking_code")); return "已更新物流編號"; });
}
export async function shippedAction(fd: FormData) {
  await run(fd, false, async (o, u) => { await markShipped(o, u); return `${o.order_no} 已標記出貨`; });
}
export async function completedAction(fd: FormData) {
  await run(fd, false, async (o, u) => { await markCompleted(o, u); return `${o.order_no} 已完成`; });
}
export async function returnedAction(fd: FormData) {
  await run(fd, true, async (o, u) => { await markReturned(o, u, fd.get("restock") === "on"); return `${o.order_no} 已標記退回`; });
}
