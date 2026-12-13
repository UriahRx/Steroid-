import "server-only";
import crypto from "node:crypto";
import { all, db, get, now, run, tx, type Q } from "./db";
import { getSettings } from "./settings";
import { audit } from "./audit";
import { sendMail } from "./mail";
import { money, STATUS_LABEL } from "./format";
import { VISIBLE } from "./products";
import { createShipment, ecpayEnabled, mapLogisticsStatus } from "./ecpay";
import type { Order, OrderItem, OrderStatus, Product, Shipment, StoreType, User } from "./types";

export class OrderError extends Error {}

export const PHONE_RE = /^09\d{8}$/;
// 超商取貨姓名需與證件相符：中文 2–5 字或英文 4–10 字（綠界規則）
export const NAME_RE = /^([一-鿿]{2,5}|[A-Za-z ]{4,10})$/;
export const MAX_ORDER_TOTAL = 20000; // 超商店到店商品價值上限

export function shippingFee(s: Awaited<ReturnType<typeof getSettings>>, storeType: StoreType, subtotal: number) {
  const threshold = Number(s.free_shipping_threshold) || 0;
  if (threshold > 0 && subtotal >= threshold) return 0;
  return Number(s[`shipping_fee_${storeType}`]) || 0;
}

async function genOrderNo(q: Q): Promise<string> {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "2-digit", month: "2-digit", day: "2-digit" })
    .format(new Date()).replace(/-/g, "");
  for (;;) {
    const no = `K${d}${crypto.randomInt(10000, 99999)}`;
    if (!(await q.get("SELECT 1 FROM orders WHERE order_no = ?", no))) return no;
  }
}

export interface CheckoutInput {
  items: { id: number; qty: number }[];
  name: string; phone: string; email: string;
  storeType: StoreType; storeId: string; storeName: string; storeAddress: string;
  note: string;
}

export async function createOrder(input: CheckoutInput): Promise<Order> {
  const name = input.name.trim();
  const phone = input.phone.replace(/[\s-]/g, "");
  const email = input.email.trim();
  if (!NAME_RE.test(name)) throw new OrderError("取件人姓名需為中文 2–5 字或英文 4–10 字，且與證件相符");
  if (!PHONE_RE.test(phone)) throw new OrderError("手機號碼格式錯誤（09 開頭 10 碼）");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new OrderError("Email 格式錯誤");
  if (!["UNIMARTC2C", "FAMIC2C"].includes(input.storeType)) throw new OrderError("請選擇取貨超商");
  if (!input.storeId.trim() || !input.storeName.trim()) throw new OrderError("請選擇取貨門市");

  const merged = new Map<number, number>();
  for (const it of input.items) {
    const q = Math.floor(Number(it.qty));
    if (Number.isInteger(it.id) && q > 0) merged.set(it.id, (merged.get(it.id) ?? 0) + q);
  }
  if (!merged.size) throw new OrderError("購物車是空的");

  const settings = await getSettings();
  const order = await tx(async (q) => {
    const t = now();
    let subtotal = 0;
    const lines: { p: Product; qty: number }[] = [];
    for (const [id, qty] of merged) {
      const p = await q.get<Product>(`SELECT p.* FROM products p WHERE p.id = ? AND ${VISIBLE}`, id, t, t);
      if (!p) throw new OrderError("有商品已下架，請重新整理購物車");
      if (p.stock < qty) throw new OrderError(`「${p.name}」庫存不足（剩 ${p.stock}）`);
      subtotal += p.price * qty;
      lines.push({ p, qty });
    }
    const fee = shippingFee(settings, input.storeType, subtotal);
    const total = subtotal + fee;
    if (total > MAX_ORDER_TOTAL) throw new OrderError(`超商取貨單筆金額上限 ${money(MAX_ORDER_TOTAL)}，請分批下單`);

    const orderNo = await genOrderNo(q);
    const expires = new Date(Date.now() + (Number(settings.payment_hours) || 24) * 3600_000).toISOString();
    const r = await q.run(
      `INSERT INTO orders(order_no, access_token, status, customer_name, customer_phone, customer_email,
        store_type, store_id, store_name, store_address, subtotal, shipping_fee, total, note, expires_at, created_at, updated_at)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      orderNo, crypto.randomBytes(16).toString("hex"), "pending_payment", name, phone, email,
      input.storeType, input.storeId.trim(), input.storeName.trim(), input.storeAddress.trim(),
      subtotal, fee, total, input.note.trim().slice(0, 500), expires, t, t,
    );
    const orderId = Number(r.lastInsertRowid);
    for (const { p, qty } of lines) {
      await q.run("INSERT INTO order_items(order_id, product_id, name, sku, price, qty) VALUES(?,?,?,?,?,?)", orderId, p.id, p.name, p.sku, p.price, qty);
      const u = await q.run("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?", qty, p.id, qty);
      if (!u.changes) throw new OrderError(`「${p.name}」庫存不足`);
      await q.run("INSERT INTO inventory_movements(product_id, change, reason, ref, created_at) VALUES(?,?,?,?,?)", p.id, -qty, "訂單保留", orderNo, t);
    }
    return (await q.get<Order>("SELECT * FROM orders WHERE id = ?", orderId))!;
  });

  await notify(order, `已收到您的訂單 ${order.order_no}`,
    `應付金額：${money(order.total)}\n請於 ${new Date(order.expires_at).toLocaleString("zh-TW", { timeZone: "Asia/Taipei" })} 前完成 LINE Pay 付款並回報交易序號。`);
  return order;
}

async function restoreStock(q: Q, orderId: number, orderNo: string, reason: string, user: User | null) {
  const t = now();
  for (const it of await q.all<OrderItem>("SELECT * FROM order_items WHERE order_id = ?", orderId)) {
    if (!it.product_id) continue;
    await q.run("UPDATE products SET stock = stock + ? WHERE id = ?", it.qty, it.product_id);
    await q.run("INSERT INTO inventory_movements(product_id, change, reason, ref, user_id, created_at) VALUES(?,?,?,?,?,?)",
      it.product_id, it.qty, reason, orderNo, user?.id ?? null, t);
  }
}

/** 逾時未付款的訂單自動取消並釋放庫存（在頁面讀取時順帶執行） */
export async function expireOrders() {
  const t = now();
  const expired = await all<Order>("SELECT * FROM orders WHERE status = 'pending_payment' AND expires_at < ?", t);
  for (const o of expired) {
    const changed = await tx(async (q) => {
      const r = await q.run("UPDATE orders SET status='cancelled', cancelled_at=?, cancel_reason='付款逾時', updated_at=? WHERE id=? AND status='pending_payment'", t, t, o.id);
      if (r.changes) await restoreStock(q, o.id, o.order_no, "逾時取消回補", null);
      return r.changes > 0;
    });
    if (changed) await audit(null, "order.expire", o.order_no);
  }
}

export async function getOrder(id: number) {
  return get<Order>("SELECT * FROM orders WHERE id = ?", id);
}
export async function getOrderForCustomer(orderNo: string, token: string) {
  const o = await get<Order>("SELECT * FROM orders WHERE order_no = ?", orderNo);
  if (!o || token.length !== o.access_token.length) return undefined;
  return crypto.timingSafeEqual(Buffer.from(o.access_token), Buffer.from(token)) ? o : undefined;
}
export async function getItems(orderId: number) {
  return all<OrderItem>("SELECT * FROM order_items WHERE order_id = ? ORDER BY id", orderId);
}
export async function getShipment(orderId: number) {
  return get<Shipment>("SELECT * FROM shipments WHERE order_id = ?", orderId);
}

async function setStatus(o: Order, from: OrderStatus[], to: OrderStatus, extra: Record<string, string | number | null> = {}, q: Q = db) {
  if (!from.includes(o.status)) throw new OrderError(`訂單 ${o.order_no} 目前為「${STATUS_LABEL[o.status]}」，無法變更為「${STATUS_LABEL[to]}」`);
  const t = now();
  const cols = Object.keys(extra);
  const r = await q.run(
    `UPDATE orders SET status = ?, updated_at = ?${cols.map((c) => `, ${c} = ?`).join("")} WHERE id = ? AND status = ?`,
    to, t, ...cols.map((c) => extra[c]), o.id, o.status,
  );
  if (!r.changes) throw new OrderError("訂單狀態已被其他人變更，請重新整理");
}

async function notify(o: Order, subject: string, body: string) {
  const s = await getSettings();
  const base = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
  const link = base ? `\n\n訂單查詢：${base}/orders/${o.order_no}?t=${o.access_token}` : "";
  await sendMail(o.customer_email, `【${s.shop_name}】${subject}`, `${o.customer_name} 您好：\n\n${body}${link}\n\n${s.shop_name}`);
}

/* ---------- 顧客端 ---------- */

export async function reportPayment(o: Order, ref: string) {
  const clean = ref.trim();
  if (!/^[A-Za-z0-9]{4,30}$/.test(clean)) throw new OrderError("請輸入 LINE Pay 交易序號（英數字，至少末 5 碼）");
  if (o.status === "pending_payment" && o.expires_at < now()) throw new OrderError("此訂單已超過付款期限");
  await setStatus(o, ["pending_payment"], "payment_reported", { payment_ref: clean, payment_reported_at: now(), payment_reject_reason: null });
  await audit(null, "order.payment_reported", o.order_no, clean);
}

/* ---------- 後台 ---------- */

export async function confirmPayment(o: Order, user: User) {
  await setStatus(o, ["payment_reported", "pending_payment"], "paid", { paid_at: now(), paid_by: user.id });
  await audit(user, "order.payment_confirm", o.order_no, { total: o.total, ref: o.payment_ref });
  await notify(o, `已確認收款 ${o.order_no}`, "我們已確認收到您的款項，將盡快為您出貨。");
}

export async function rejectPayment(o: Order, user: User, reason: string) {
  const hours = Number((await getSettings()).payment_hours) || 24;
  await setStatus(o, ["payment_reported"], "pending_payment", {
    payment_reject_reason: reason || "查無此筆付款",
    expires_at: new Date(Date.now() + hours * 3600_000).toISOString(),
  });
  await audit(user, "order.payment_reject", o.order_no, reason);
  await notify(o, `付款確認未通過 ${o.order_no}`, `原因：${reason || "查無此筆付款"}\n請確認後重新回報交易序號。`);
}

export async function cancelOrder(o: Order, user: User, reason: string) {
  await tx(async (q) => {
    await setStatus(o, ["pending_payment", "payment_reported", "paid", "shipment_created"], "cancelled", {
      cancelled_at: now(), cancel_reason: reason || "後台取消",
    }, q);
    await restoreStock(q, o.id, o.order_no, "取消回補", user);
  });
  await audit(user, "order.cancel", o.order_no, { reason, wasPaid: !!o.paid_at });
  await notify(o, `訂單已取消 ${o.order_no}`, `取消原因：${reason || "—"}${o.paid_at ? "\n已付款項將由專人與您聯繫退款。" : ""}`);
}

export async function markShipped(o: Order, user: User) {
  await setStatus(o, ["shipment_created"], "shipped", { shipped_at: now() });
  await audit(user, "order.shipped", o.order_no);
  await notify(o, `商品已出貨 ${o.order_no}`, `商品已寄出至 ${o.store_name}，到店後會有簡訊通知，請攜帶證件取貨。`);
}

export async function markArrived(o: Order, user: User | null) {
  await setStatus(o, ["shipped"], "arrived");
  await audit(user, "order.arrived", o.order_no);
}

export async function markCompleted(o: Order, user: User | null) {
  await setStatus(o, ["shipped", "arrived"], "completed", { completed_at: now() });
  await audit(user, "order.completed", o.order_no);
}

export async function markReturned(o: Order, user: User | null, restock: boolean) {
  await tx(async (q) => {
    await setStatus(o, ["shipped", "arrived"], "returned", {}, q);
    if (restock) await restoreStock(q, o.id, o.order_no, "退回回補", user);
  });
  await audit(user, "order.returned", o.order_no, { restock });
}

export async function setInternalNote(o: Order, user: User, note: string) {
  await run("UPDATE orders SET internal_note = ?, updated_at = ? WHERE id = ?", note.slice(0, 2000), now(), o.id);
  await audit(user, "order.note", o.order_no);
}

/** 批次建立物流單：有設定綠界就串 API，否則建立「手動出貨」紀錄 */
export async function createShipments(orderIds: number[], user: User) {
  const s = await getSettings();
  const useEcpay = ecpayEnabled();
  const results: { orderNo: string; ok: boolean; message: string }[] = [];
  for (const id of orderIds) {
    const o = await getOrder(id);
    if (!o) continue;
    if (o.status !== "paid") { results.push({ orderNo: o.order_no, ok: false, message: "非待出貨狀態" }); continue; }
    try {
      const t = now();
      if (useEcpay) {
        if (!s.sender_name || !s.sender_phone) throw new OrderError("請先到「設定」填寫寄件人姓名與手機");
        const c = await createShipment(o, { name: s.sender_name, phone: s.sender_phone }, `${s.shop_name}商品`);
        await run(`INSERT INTO shipments(order_id, provider, logistics_id, payment_no, validation_no, tracking_code, created_at, updated_at)
             VALUES(?,?,?,?,?,?,?,?)`, o.id, "ecpay", c.logisticsId, c.paymentNo, c.validationNo, c.paymentNo, t, t);
      } else {
        await run("INSERT INTO shipments(order_id, provider, created_at, updated_at) VALUES(?,?,?,?)", o.id, "manual", t, t);
      }
      await setStatus(o, ["paid"], "shipment_created");
      await audit(user, "order.shipment_created", o.order_no, useEcpay ? "ecpay" : "manual");
      results.push({ orderNo: o.order_no, ok: true, message: useEcpay ? "已建立綠界物流單" : "已建立（手動出貨）" });
    } catch (e) {
      results.push({ orderNo: o.order_no, ok: false, message: e instanceof Error ? e.message : String(e) });
    }
  }
  return results;
}

export async function setTrackingCode(o: Order, user: User, code: string) {
  await run("UPDATE shipments SET tracking_code = ?, updated_at = ? WHERE order_id = ?", code.trim(), now(), o.id);
  await audit(user, "shipment.tracking", o.order_no, code);
}

/** 綠界物流狀態回傳 */
export async function applyLogisticsNotify(p: Record<string, string>) {
  const sh = await get<Shipment>("SELECT * FROM shipments WHERE logistics_id = ?", p.AllPayLogisticsID ?? "");
  if (!sh) return;
  await run("UPDATE shipments SET status_code = ?, status_msg = ?, updated_at = ? WHERE id = ?", p.RtnCode ?? "", p.RtnMsg ?? "", now(), sh.id);
  const o = await getOrder(sh.order_id);
  if (!o) return;
  const next = mapLogisticsStatus(p.RtnCode ?? "");
  try {
    if (next === "arrived" && o.status === "shipped") {
      await markArrived(o, null);
      await notify(o, `商品已到店 ${o.order_no}`, `您的商品已送達 ${o.store_name}，請於 7 天內攜帶證件取貨。`);
    } else if (next === "completed" && ["shipped", "arrived"].includes(o.status)) await markCompleted(o, null);
    else if (next === "returned" && ["shipped", "arrived"].includes(o.status)) await markReturned(o, null, false);
  } catch (e) {
    console.error("[logistics-notify]", e);
  }
}
