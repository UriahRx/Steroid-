import type { Category, Product, ProductImage } from "@/lib/types";
import { removeImage, saveProduct, setMainImage } from "./actions";

const toLocal = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "Asia/Taipei" }).slice(0, 16).replace(" ", "T") : "";

export default function ProductForm({ p, images, categories }: { p?: Product; images: ProductImage[]; categories: Category[] }) {
  return (
    <div className="space-y-4">
      <form action={saveProduct} className="space-y-4">
        {p && <input type="hidden" name="id" value={p.id} />}
        <section className="card grid gap-3 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">基本資料</h2>
          <div className="sm:col-span-2"><label className="label">商品名稱 *</label><input name="name" required defaultValue={p?.name} className="input" /></div>
          <div>
            <label className="label">分類</label>
            <select name="category_id" defaultValue={p?.category_id ?? ""} className="input">
              <option value="">未分類</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div><label className="label">健康食品字號（小綠人，無則留空）</label><input name="health_food_cert" defaultValue={p?.health_food_cert} placeholder="衛部健食字第A00xxx號" className="input" /></div>
          <div><label className="label">售價 *</label><input name="price" type="number" min={0} required defaultValue={p?.price} className="input" /></div>
          <div><label className="label">原價（顯示刪除線，可留空）</label><input name="compare_price" type="number" min={0} defaultValue={p?.compare_price ?? ""} className="input" /></div>
          <div><label className="label">SKU（店內貨號）</label><input name="sku" defaultValue={p?.sku ?? ""} className="input" /></div>
          <div><label className="label">條碼</label><input name="barcode" defaultValue={p?.barcode ?? ""} className="input" /></div>
          <div><label className="label">重量（公克，超商限 5 公斤內）</label><input name="weight_g" type="number" min={0} defaultValue={p?.weight_g ?? ""} className="input" /></div>
          {!p && <div><label className="label">初始庫存</label><input name="stock" type="number" min={0} defaultValue={0} className="input" /></div>}
          <div><label className="label">低庫存警示門檻</label><input name="low_stock_threshold" type="number" min={0} defaultValue={p?.low_stock_threshold ?? 5} className="input" /></div>
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold">商品說明</h2>
          <p className="rounded bg-amber-50 p-2 text-xs text-amber-800">食品文案不得宣稱治療、預防、改善疾病等醫療效能；儲存時系統會自動檢查常見違規詞彙。</p>
          <div><label className="label">簡短說明（顯示於價格上方）</label><textarea name="short_desc" rows={2} defaultValue={p?.short_desc} className="input" /></div>
          <div><label className="label">商品介紹</label><textarea name="description" rows={6} defaultValue={p?.description} className="input" /></div>
          <div><label className="label">成分</label><textarea name="ingredients" rows={3} defaultValue={p?.ingredients} className="input" /></div>
          <div><label className="label">食用方式</label><textarea name="usage" rows={2} defaultValue={p?.usage} className="input" /></div>
          <div><label className="label">注意事項</label><textarea name="caution" rows={3} defaultValue={p?.caution} className="input" /></div>
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold">圖片</h2>
          <input type="file" name="images" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="input" />
          <p className="text-xs text-gray-500">可一次選多張，每張 5MB 內；儲存後新增。第一張為主圖。</p>
        </section>

        <section className="card grid gap-3 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">上架設定</h2>
          <div>
            <label className="label">狀態</label>
            <select name="status" defaultValue={p?.status ?? "draft"} className="input">
              <option value="draft">草稿（前台看不到）</option>
              <option value="active">上架</option>
              <option value="inactive">下架</option>
            </select>
          </div>
          <div><label className="label">排序（數字小的在前）</label><input name="sort" type="number" defaultValue={p?.sort ?? 0} className="input" /></div>
          <div><label className="label">排程上架時間（可留空）</label><input name="publish_at" type="datetime-local" defaultValue={toLocal(p?.publish_at ?? null)} className="input" /></div>
          <div><label className="label">排程下架時間（可留空）</label><input name="unpublish_at" type="datetime-local" defaultValue={toLocal(p?.unpublish_at ?? null)} className="input" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={!!p?.featured} />首頁精選推薦</label>
        </section>

        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-gray-200 bg-gray-50/95 py-3">
          <button className="btn-primary px-8">儲存</button>
        </div>
      </form>

      {images.length > 0 && (
        <section className="card">
          <h2 className="mb-2 font-bold">目前圖片</h2>
          <div className="flex flex-wrap gap-3">
            {images.map((img, i) => (
              <div key={img.id} className="w-28 space-y-1 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.path} alt="" className={`h-28 w-28 rounded-lg border-2 object-cover ${i === 0 ? "border-brand" : "border-gray-200"}`} />
                {i === 0 ? <p className="text-xs text-brand">主圖</p> : (
                  <form action={setMainImage}><input type="hidden" name="image_id" value={img.id} /><button className="text-xs text-brand">設為主圖</button></form>
                )}
                <form action={removeImage}><input type="hidden" name="image_id" value={img.id} /><button className="text-xs text-red-600">刪除</button></form>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
