import Link from "next/link";
import Flash from "@/components/Flash";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { money } from "@/lib/format";
import { listCategories } from "@/lib/products";
import { batchStatus, importCsv } from "./actions";

const STATUS: Record<string, [string, string]> = {
  draft: ["草稿", "bg-gray-100 text-gray-600"],
  active: ["上架中", "bg-green-100 text-green-800"],
  inactive: ["已下架", "bg-red-100 text-red-700"],
};

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (sp.q) { where.push("(p.name LIKE ? OR p.sku LIKE ? OR p.barcode = ?)"); params.push(`%${sp.q}%`, `%${sp.q}%`, sp.q); }
  if (sp.status) { where.push("p.status = ?"); params.push(sp.status); }
  if (sp.c) { where.push("p.category_id = ?"); params.push(Number(sp.c)); }
  if (sp.low) where.push("p.stock <= p.low_stock_threshold");
  const rows = await all<{ id: number; name: string; sku: string | null; price: number; stock: number; low_stock_threshold: number; status: string; category_name: string | null; image: string | null; publish_at: string | null; unpublish_at: string | null }>(
    `SELECT p.*, c.name category_name, (SELECT path FROM product_images i WHERE i.product_id = p.id ORDER BY sort, id LIMIT 1) image
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY p.updated_at DESC`, ...params);
  const cats = await listCategories();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">商品管理</h1>
        <div className="flex gap-2">
          <a href="/admin/export/products" className="btn-outline">匯出 CSV</a>
          <Link href="/admin/products/new" className="btn-primary">＋ 新增商品</Link>
        </div>
      </div>
      <Flash msg={sp.msg} err={sp.err} />
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="名稱／SKU／條碼" className="input w-48" />
        <select name="status" defaultValue={sp.status ?? ""} className="input w-32">
          <option value="">全部狀態</option><option value="active">上架中</option><option value="inactive">已下架</option><option value="draft">草稿</option>
        </select>
        <select name="c" defaultValue={sp.c ?? ""} className="input w-36">
          <option value="">全部分類</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="low" defaultChecked={!!sp.low} />低庫存</label>
        <button className="btn-outline">篩選</button>
      </form>

      <form action={batchStatus} className="card overflow-x-auto p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 p-3 text-sm">
          <span className="text-gray-500">勾選後批次：</span>
          <button name="batch" value="active" className="btn-outline btn-sm">上架</button>
          <button name="batch" value="inactive" className="btn-outline btn-sm">下架</button>
          <button name="batch" value="draft" className="btn-outline btn-sm">改為草稿</button>
        </div>
        <table className="table">
          <thead><tr><th></th><th>商品</th><th>分類</th><th>售價</th><th>庫存</th><th>狀態</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td><input type="checkbox" name="ids" value={p.id} /></td>
                <td>
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-2 hover:text-brand">
                    <span className="h-10 w-10 shrink-0 overflow-hidden rounded bg-gray-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}
                    </span>
                    <span><span className="font-medium">{p.name}</span>{p.sku && <span className="block text-xs text-gray-400">{p.sku}</span>}</span>
                  </Link>
                </td>
                <td>{p.category_name ?? "—"}</td>
                <td>{money(p.price)}</td>
                <td className={p.stock <= p.low_stock_threshold ? "font-bold text-red-600" : ""}>{p.stock}</td>
                <td>
                  <span className={`badge ${STATUS[p.status][1]}`}>{STATUS[p.status][0]}</span>
                  {(p.publish_at || p.unpublish_at) && <span className="ml-1 text-xs text-gray-400">排程</span>}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="py-6 text-center text-gray-500">沒有商品</td></tr>}
          </tbody>
        </table>
      </form>

      <form action={importCsv} className="card space-y-2 text-sm">
        <h2 className="font-bold">CSV 批次匯入</h2>
        <p className="text-gray-500">欄位：<code>sku, name, price, stock, category, barcode, short_desc</code>（前三欄必填）。以 SKU 比對：已存在則更新價格／庫存，新商品以「草稿」建立，補上圖片與說明後再上架。</p>
        <div className="flex gap-2"><input type="file" name="file" accept=".csv,text/csv" className="input" /><button className="btn-outline">匯入</button></div>
      </form>
    </div>
  );
}
