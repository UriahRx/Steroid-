import Flash from "@/components/Flash";
import ConfirmButton from "@/components/ConfirmButton";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { all, now, run } from "@/lib/db";
import { back, int, str } from "@/lib/nav";

async function save(fd: FormData) {
  "use server";
  const user = await requireUser("admin");
  const id = int(fd, "id");
  const name = str(fd, "name");
  if (!name) back("/admin/categories", { err: "請輸入分類名稱" });
  const sort = int(fd, "sort") ?? 0;
  if (id) await run("UPDATE categories SET name = ?, sort = ? WHERE id = ?", name, sort, id);
  else await run("INSERT INTO categories(name, sort, created_at) VALUES(?,?,?)", name, sort, now());
  await audit(user, id ? "category.update" : "category.create", name);
  back("/admin/categories", { msg: "已儲存" });
}

async function remove(fd: FormData) {
  "use server";
  const user = await requireUser("admin");
  const id = int(fd, "id")!;
  await run("UPDATE products SET category_id = NULL WHERE category_id = ?", id);
  await run("DELETE FROM categories WHERE id = ?", id);
  await audit(user, "category.delete", String(id));
  back("/admin/categories", { msg: "已刪除，原分類商品改為未分類" });
}

export default async function Categories({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const rows = await all<{ id: number; name: string; sort: number; n: number }>(
    "SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) n FROM categories c ORDER BY sort, id");
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-xl font-bold">商品分類</h1>
      <Flash msg={sp.msg} err={sp.err} />
      <div className="card space-y-2">
        {rows.map((c) => (
          <div key={c.id} className="flex items-center gap-2">
            <form action={save} className="flex flex-1 gap-2">
              <input type="hidden" name="id" value={c.id} />
              <input name="name" defaultValue={c.name} className="input flex-1" />
              <input name="sort" type="number" defaultValue={c.sort} className="input w-20" title="排序" />
              <span className="w-16 self-center text-xs text-gray-500">{c.n} 項</span>
              <button className="btn-outline btn-sm">儲存</button>
            </form>
            <form action={remove}><input type="hidden" name="id" value={c.id} /><ConfirmButton message={`刪除分類「${c.name}」？`} className="btn-danger btn-sm">刪除</ConfirmButton></form>
          </div>
        ))}
        {!rows.length && <p className="text-sm text-gray-500">尚無分類</p>}
      </div>
      <form action={save} className="card flex gap-2">
        <input name="name" placeholder="新分類名稱，例：益生菌、維他命、魚油" className="input flex-1" />
        <input name="sort" type="number" placeholder="排序" className="input w-20" />
        <button className="btn-primary">新增</button>
      </form>
    </div>
  );
}
