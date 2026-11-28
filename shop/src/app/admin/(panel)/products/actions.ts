"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { all, get, now, run, tx } from "@/lib/db";
import { findClaimWords } from "@/lib/claims";
import { back, int, str } from "@/lib/nav";
import { deleteImage, saveImage } from "@/lib/uploads";
import type { Product, ProductStatus } from "@/lib/types";

const toIso = (v: string) => (v ? new Date(`${v}:00+08:00`).toISOString() : null);

export async function saveProduct(fd: FormData) {
  const user = await requireUser("admin");
  const id = int(fd, "id");
  const status = (["draft", "active", "inactive"].includes(str(fd, "status")) ? str(fd, "status") : "draft") as ProductStatus;
  const name = str(fd, "name");
  const price = int(fd, "price");
  const path = id ? `/admin/products/${id}` : "/admin/products/new";
  if (!name) back(path, { err: "請填寫商品名稱" });
  if (price === null || price < 0) back(path, { err: "請填寫正確售價" });
  const f = {
    name, price,
    category_id: int(fd, "category_id"),
    compare_price: int(fd, "compare_price"),
    sku: str(fd, "sku") || null,
    barcode: str(fd, "barcode") || null,
    short_desc: str(fd, "short_desc"),
    description: str(fd, "description"),
    ingredients: str(fd, "ingredients"),
    usage: str(fd, "usage"),
    caution: str(fd, "caution"),
    health_food_cert: str(fd, "health_food_cert"),
    weight_g: int(fd, "weight_g"),
    low_stock_threshold: int(fd, "low_stock_threshold") ?? 5,
    status,
    publish_at: toIso(str(fd, "publish_at")),
    unpublish_at: toIso(str(fd, "unpublish_at")),
    featured: fd.get("featured") === "on" ? 1 : 0,
    sort: int(fd, "sort") ?? 0,
  };
  const files = fd.getAll("images").filter((x): x is File => x instanceof File && x.size > 0);
  const paths: string[] = [];
  try { for (const file of files) paths.push(await saveImage(file)); }
  catch (e) { back(path, { err: (e as Error).message }); }

  const t = now();
  const cols = Object.keys(f) as (keyof typeof f)[];
  const pid = await tx(async (q) => {
    let pid = id;
    if (pid) {
      await q.run(`UPDATE products SET ${cols.map((c) => `${c} = ?`).join(", ")}, updated_at = ? WHERE id = ?`, ...cols.map((c) => f[c]), t, pid);
    } else {
      const initial = Math.max(int(fd, "stock") ?? 0, 0);
      const r = await q.run(`INSERT INTO products(${cols.join(", ")}, stock, created_at, updated_at) VALUES(${cols.map(() => "?").join(", ")}, ?, ?, ?)`,
        ...cols.map((c) => f[c]), initial, t, t);
      pid = Number(r.lastInsertRowid);
      if (initial) await q.run("INSERT INTO inventory_movements(product_id, change, reason, user_id, created_at) VALUES(?,?,?,?,?)", pid, initial, "初始庫存", user.id, t);
    }
    const maxSort = (await q.get<{ m: number }>("SELECT COALESCE(MAX(sort), -1) m FROM product_images WHERE product_id = ?", pid))!.m;
    for (const [i, p] of paths.entries()) await q.run("INSERT INTO product_images(product_id, path, sort) VALUES(?,?,?)", pid!, p, maxSort + 1 + i);
    return pid!;
  });
  await audit(user, id ? "product.update" : "product.create", `product:${pid}`, { name, price, status });
  revalidatePath("/");
  const words = findClaimWords(f.name, f.short_desc, f.description, f.usage);
  back(`/admin/products/${pid}`, words.length
    ? { err: `已儲存，但文案含疑似醫療效能詞彙：${words.join("、")}\n食品廣告不得宣稱療效（食安法 §28），請修改。若為健康食品，僅可宣稱核定之保健功效。` }
    : { msg: "已儲存" });
}

export async function adjustStock(fd: FormData) {
  const user = await requireUser("admin");
  const id = int(fd, "id")!;
  const change = int(fd, "change");
  const reason = str(fd, "reason") || "手動調整";
  if (!change) back(`/admin/products/${id}`, { err: "請輸入調整數量（正數為入庫、負數為出庫）" });
  const p = await get<Product>("SELECT * FROM products WHERE id = ?", id);
  if (!p) back("/admin/products", { err: "查無商品" });
  if (p.stock + change < 0) back(`/admin/products/${id}`, { err: `庫存不可小於 0（目前 ${p.stock}）` });
  await tx(async (q) => {
    await q.run("UPDATE products SET stock = stock + ?, updated_at = ? WHERE id = ?", change, now(), id);
    await q.run("INSERT INTO inventory_movements(product_id, change, reason, user_id, created_at) VALUES(?,?,?,?,?)", id, change, reason, user.id, now());
  });
  await audit(user, "product.stock", `product:${id}`, { change, reason });
  back(`/admin/products/${id}`, { msg: `庫存已調整 ${change > 0 ? "+" : ""}${change}` });
}

export async function removeImage(fd: FormData) {
  const user = await requireUser("admin");
  const imgId = int(fd, "image_id")!;
  const img = await get<{ product_id: number; path: string }>("SELECT product_id, path FROM product_images WHERE id = ?", imgId);
  if (!img) back("/admin/products");
  await run("DELETE FROM product_images WHERE id = ?", imgId);
  await deleteImage(img.path);
  await audit(user, "product.image_delete", `product:${img.product_id}`);
  back(`/admin/products/${img.product_id}`, { msg: "已刪除圖片" });
}

export async function setMainImage(fd: FormData) {
  await requireUser("admin");
  const imgId = int(fd, "image_id")!;
  const img = await get<{ product_id: number }>("SELECT product_id FROM product_images WHERE id = ?", imgId);
  if (!img) back("/admin/products");
  await run("UPDATE product_images SET sort = sort + 1 WHERE product_id = ?", img.product_id);
  await run("UPDATE product_images SET sort = 0 WHERE id = ?", imgId);
  back(`/admin/products/${img.product_id}`, { msg: "已設為主圖" });
}

export async function batchStatus(fd: FormData) {
  const user = await requireUser("admin");
  const ids = fd.getAll("ids").map(Number).filter(Boolean);
  const status = str(fd, "batch");
  if (!ids.length) back("/admin/products", { err: "請先勾選商品" });
  if (!["active", "inactive", "draft"].includes(status)) back("/admin/products");
  await run(`UPDATE products SET status = ?, updated_at = ? WHERE id IN (${ids.map(() => "?").join(",")})`, status, now(), ...ids);
  await audit(user, "product.batch_status", ids.join(","), status);
  revalidatePath("/");
  back("/admin/products", { msg: `已更新 ${ids.length} 項商品狀態` });
}

export async function deleteProduct(fd: FormData) {
  const user = await requireUser("admin");
  const id = int(fd, "id")!;
  const imgs = await all<{ path: string }>("SELECT path FROM product_images WHERE product_id = ?", id);
  await tx(async (q) => {
    await q.run("DELETE FROM product_images WHERE product_id = ?", id);
    await q.run("DELETE FROM inventory_movements WHERE product_id = ?", id);
    await q.run("DELETE FROM products WHERE id = ?", id);
  });
  for (const i of imgs) await deleteImage(i.path);
  await audit(user, "product.delete", `product:${id}`);
  redirect("/admin/products?msg=" + encodeURIComponent("已刪除商品"));
}

/** CSV 匯入：以 SKU 比對，有則更新、無則新增（新增預設為草稿） */
export async function importCsv(fd: FormData) {
  const user = await requireUser("admin");
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) back("/admin/products", { err: "請選擇 CSV 檔" });
  const rows = parseCsv((await file.text()).replace(/^﻿/, ""));
  const header = rows.shift()?.map((h) => h.trim()) ?? [];
  const idx = (k: string) => header.indexOf(k);
  if (idx("sku") < 0 || idx("name") < 0 || idx("price") < 0) back("/admin/products", { err: "CSV 必須包含 sku, name, price 欄位" });
  let created = 0, updated = 0;
  const cats = new Map((await all<{ id: number; name: string }>("SELECT id, name FROM categories")).map((c) => [c.name, c.id]));
  const t = now();
  await tx(async (q) => {
    for (const r of rows) {
      const v = (k: string) => (idx(k) >= 0 ? (r[idx(k)] ?? "").trim() : "");
      const sku = v("sku"), name = v("name"), price = Math.round(Number(v("price")));
      if (!sku || !name || !Number.isFinite(price)) continue;
      const catName = v("category");
      let catId: number | null = null;
      if (catName) {
        catId = cats.get(catName) ?? null;
        if (!catId) { catId = Number((await q.run("INSERT INTO categories(name, created_at) VALUES(?,?)", catName, t)).lastInsertRowid); cats.set(catName, catId); }
      }
      const existing = await q.get<Product>("SELECT * FROM products WHERE sku = ?", sku);
      const stock = v("stock") === "" ? null : Math.round(Number(v("stock")));
      if (existing) {
        await q.run("UPDATE products SET name=?, price=?, category_id=COALESCE(?, category_id), barcode=COALESCE(NULLIF(?,''), barcode), short_desc=COALESCE(NULLIF(?,''), short_desc), updated_at=? WHERE id=?",
          name, price, catId, v("barcode"), v("short_desc"), t, existing.id);
        if (stock !== null && Number.isFinite(stock) && stock !== existing.stock) {
          await q.run("UPDATE products SET stock = ? WHERE id = ?", stock, existing.id);
          await q.run("INSERT INTO inventory_movements(product_id, change, reason, user_id, created_at) VALUES(?,?,?,?,?)", existing.id, stock - existing.stock, "CSV 匯入盤點", user.id, t);
        }
        updated++;
      } else {
        const r2 = await q.run("INSERT INTO products(name, price, sku, barcode, category_id, short_desc, stock, status, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
          name, price, sku, v("barcode") || null, catId, v("short_desc"), stock && stock > 0 ? stock : 0, "draft", t, t);
        if (stock && stock > 0) await q.run("INSERT INTO inventory_movements(product_id, change, reason, user_id, created_at) VALUES(?,?,?,?,?)", r2.lastInsertRowid, stock, "CSV 匯入", user.id, t);
        created++;
      }
    }
  });
  await audit(user, "product.import", file.name, { created, updated });
  back("/admin/products", { msg: `匯入完成：新增 ${created} 項（草稿）、更新 ${updated} 項` });
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); cur = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur);
  if (row.some((x) => x !== "")) rows.push(row);
  return rows;
}
