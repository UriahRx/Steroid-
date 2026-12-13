import Link from "next/link";
import { notFound } from "next/navigation";
import Flash from "@/components/Flash";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { fmtTime } from "@/lib/format";
import { listCategories } from "@/lib/products";
import type { Product, ProductImage } from "@/lib/types";
import { adjustStock, deleteProduct } from "../actions";
import ProductForm from "../ProductForm";
import ConfirmButton from "@/components/ConfirmButton";

export default async function EditProduct({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireUser("admin");
  const { id } = await params;
  const sp = await searchParams;
  const p = await get<Product>("SELECT * FROM products WHERE id = ?", Number(id));
  if (!p) notFound();
  const images = await all<ProductImage>("SELECT * FROM product_images WHERE product_id = ? ORDER BY sort, id", p.id);
  const moves = await all<{ id: number; change: number; reason: string; ref: string | null; created_at: string; username: string | null }>(
    "SELECT m.*, u.username FROM inventory_movements m LEFT JOIN users u ON u.id = m.user_id WHERE product_id = ? ORDER BY m.id DESC LIMIT 30", p.id);
  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">編輯商品</h1>
        <Link href={`/products/${p.id}`} target="_blank" className="text-sm text-brand">前台預覽 ↗</Link>
      </div>
      <Flash msg={sp.msg} err={sp.err} />
      <ProductForm p={p} images={images} categories={await listCategories()} />

      <section className="card space-y-3">
        <h2 className="font-bold">庫存：目前 <span className="text-brand">{p.stock}</span></h2>
        <form action={adjustStock} className="flex flex-wrap gap-2">
          <input type="hidden" name="id" value={p.id} />
          <input name="change" type="number" required placeholder="+10 入庫 / -2 報廢" className="input w-44" />
          <input name="reason" placeholder="原因（進貨、盤點、報廢…）" className="input flex-1" />
          <button className="btn-outline">調整庫存</button>
        </form>
        <table className="table">
          <thead><tr><th>時間</th><th>異動</th><th>原因</th><th>單號</th><th>人員</th></tr></thead>
          <tbody>
            {moves.map((m) => (
              <tr key={m.id}>
                <td className="whitespace-nowrap">{fmtTime(m.created_at)}</td>
                <td className={m.change > 0 ? "text-green-700" : "text-red-600"}>{m.change > 0 ? "+" : ""}{m.change}</td>
                <td>{m.reason}</td><td>{m.ref ?? ""}</td><td>{m.username ?? "系統"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <form action={deleteProduct} className="card flex items-center justify-between">
        <input type="hidden" name="id" value={p.id} />
        <span className="text-sm text-gray-500">刪除後無法復原（歷史訂單仍保留品名與價格）。一般建議改用「下架」。</span>
        <ConfirmButton message="確定刪除此商品？" className="btn-danger">刪除商品</ConfirmButton>
      </form>
    </div>
  );
}
