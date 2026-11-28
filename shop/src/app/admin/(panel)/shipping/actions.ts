"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { back } from "@/lib/nav";
import { createShipments, getOrder, markShipped, OrderError } from "@/lib/orders";

export async function createShipmentsAction(fd: FormData) {
  const user = await requireUser();
  const ids = fd.getAll("ids").map(Number).filter(Boolean);
  if (!ids.length) back("/admin/shipping", { err: "請先勾選訂單" });
  const results = await createShipments(ids, user);
  const ok = results.filter((r) => r.ok).length;
  const fails = results.filter((r) => !r.ok).map((r) => `${r.orderNo}：${r.message}`);
  revalidatePath("/admin", "layout");
  back("/admin/shipping?tab=created", fails.length
    ? { err: `成功 ${ok} 筆，失敗 ${fails.length} 筆\n${fails.join("\n")}` }
    : { msg: `已建立 ${ok} 筆物流單，請列印揀貨單與託運單` });
}

export async function batchShippedAction(fd: FormData) {
  const user = await requireUser();
  const ids = fd.getAll("ids").map(Number).filter(Boolean);
  if (!ids.length) back("/admin/shipping?tab=created", { err: "請先勾選訂單" });
  const fails: string[] = [];
  for (const id of ids) {
    const o = await getOrder(id);
    if (!o) continue;
    try { await markShipped(o, user); } catch (e) { fails.push(e instanceof OrderError ? e.message : String(e)); }
  }
  revalidatePath("/admin", "layout");
  back("/admin/shipping?tab=created", fails.length ? { err: fails.join("\n") } : { msg: `已標記 ${ids.length} 筆出貨，並通知顧客` });
}
