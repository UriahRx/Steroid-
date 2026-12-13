import "server-only";
import { all, get } from "./db";
import type { Category, Product, ProductImage } from "./types";

/** 前台可見：已上架，且在排程上下架時間內 */
export const VISIBLE = `p.status = 'active'
  AND (p.publish_at IS NULL OR p.publish_at <= ?)
  AND (p.unpublish_at IS NULL OR p.unpublish_at > ?)`;

export type ProductCard = Product & { image: string | null; category_name: string | null };

const CARD_SELECT = `SELECT p.*, c.name AS category_name,
  (SELECT path FROM product_images i WHERE i.product_id = p.id ORDER BY i.sort, i.id LIMIT 1) AS image
  FROM products p LEFT JOIN categories c ON c.id = p.category_id`;

export async function listVisible(opts: { categoryId?: number; q?: string; sort?: string; featured?: boolean; limit?: number } = {}): Promise<ProductCard[]> {
  const t = new Date().toISOString();
  const where = [VISIBLE];
  const params: (string | number)[] = [t, t];
  if (opts.categoryId) { where.push("p.category_id = ?"); params.push(opts.categoryId); }
  if (opts.featured) where.push("p.featured = 1");
  if (opts.q) {
    where.push("(p.name LIKE ? OR p.short_desc LIKE ? OR p.ingredients LIKE ? OR p.barcode = ?)");
    const like = `%${opts.q}%`;
    params.push(like, like, like, opts.q);
  }
  const order =
    opts.sort === "price_asc" ? "p.price ASC" :
    opts.sort === "price_desc" ? "p.price DESC" :
    opts.sort === "new" ? "p.created_at DESC" :
    opts.sort === "hot" ? "(SELECT COALESCE(SUM(oi.qty),0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.product_id = p.id AND o.status NOT IN ('cancelled')) DESC" :
    "p.featured DESC, p.sort ASC, p.id DESC";
  const limit = opts.limit ? ` LIMIT ${Math.floor(opts.limit)}` : "";
  return all<ProductCard>(`${CARD_SELECT} WHERE ${where.join(" AND ")} ORDER BY ${order}${limit}`, ...params);
}

export async function getVisible(id: number): Promise<(ProductCard & { images: ProductImage[] }) | undefined> {
  const t = new Date().toISOString();
  const p = await get<ProductCard>(`${CARD_SELECT} WHERE p.id = ? AND ${VISIBLE}`, id, t, t);
  if (!p) return undefined;
  return { ...p, images: await all<ProductImage>("SELECT * FROM product_images WHERE product_id = ? ORDER BY sort, id", id) };
}

export async function getVisibleByIds(ids: number[]): Promise<ProductCard[]> {
  const clean = ids.filter((n) => Number.isInteger(n) && n > 0);
  if (!clean.length) return [];
  const t = new Date().toISOString();
  return all<ProductCard>(`${CARD_SELECT} WHERE p.id IN (${clean.map(() => "?").join(",")}) AND ${VISIBLE}`, ...clean, t, t);
}

export async function listCategories(): Promise<Category[]> {
  return all<Category>("SELECT * FROM categories ORDER BY sort, id");
}
