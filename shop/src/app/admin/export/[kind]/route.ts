import { currentUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { fmtTime, STATUS_LABEL, STORE_LABEL } from "@/lib/format";
import type { Order, OrderStatus, StoreType } from "@/lib/types";

export const dynamic = "force-dynamic";

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // 防止 CSV 公式注入
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const csv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");

export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { kind } = await params;
  const sp = new URL(req.url).searchParams;
  const stamp = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });

  if (kind === "products") {
    if (user.role !== "admin") return new Response("Forbidden", { status: 403 });
    const rows = await all<Record<string, unknown>>(
      "SELECT p.sku, p.name, p.price, p.stock, c.name category, p.barcode, p.short_desc, p.status FROM products p LEFT JOIN categories c ON c.id = p.category_id ORDER BY p.id");
    const body = csv([["sku", "name", "price", "stock", "category", "barcode", "short_desc", "status"], ...rows.map((r) => Object.values(r))]);
    return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="products-${stamp}.csv"` } });
  }

  if (kind === "orders") {
    const where: string[] = [];
    const p: string[] = [];
    if (sp.get("status")) { where.push("status = ?"); p.push(sp.get("status")!); }
    if (sp.get("q")) { const q = `%${sp.get("q")}%`; where.push("(order_no LIKE ? OR customer_phone LIKE ? OR customer_name LIKE ?)"); p.push(q, q, q); }
    if (sp.get("from")) { where.push("created_at >= ?"); p.push(new Date(`${sp.get("from")}T00:00:00+08:00`).toISOString()); }
    if (sp.get("to")) { where.push("created_at < ?"); p.push(new Date(new Date(`${sp.get("to")}T00:00:00+08:00`).getTime() + 86400_000).toISOString()); }
    const orders = await all<Order & { items: string; tracking_code: string | null }>(
      `SELECT o.*, s.tracking_code, (SELECT GROUP_CONCAT(name || ' x' || qty, '; ') FROM order_items WHERE order_id = o.id) items
       FROM orders o LEFT JOIN shipments s ON s.order_id = o.id ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY o.id`, ...p);
    const body = csv([
      ["訂單編號", "狀態", "下單時間", "取件人", "手機", "Email", "超商", "店號", "門市", "商品", "小計", "運費", "總計", "LINE Pay 序號", "收款時間", "寄件代碼", "備註"],
      ...orders.map((o) => [o.order_no, STATUS_LABEL[o.status as OrderStatus], fmtTime(o.created_at), o.customer_name, o.customer_phone, o.customer_email,
        STORE_LABEL[o.store_type as StoreType], o.store_id, o.store_name, o.items, o.subtotal, o.shipping_fee, o.total, o.payment_ref, fmtTime(o.paid_at), o.tracking_code, o.note]),
    ]);
    return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orders-${stamp}.csv"` } });
  }
  return new Response("Not found", { status: 404 });
}
