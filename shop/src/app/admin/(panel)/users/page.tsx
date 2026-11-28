import Flash from "@/components/Flash";
import { audit } from "@/lib/audit";
import { hashPassword, requireUser } from "@/lib/auth";
import { all, get, now, run } from "@/lib/db";
import { back, int, str } from "@/lib/nav";
import type { User } from "@/lib/types";

async function create(fd: FormData) {
  "use server";
  const me = await requireUser("admin");
  const username = str(fd, "username"), pw = str(fd, "password"), role = str(fd, "role") === "admin" ? "admin" : "staff";
  if (!/^[A-Za-z0-9_.-]{3,30}$/.test(username)) back("/admin/users", { err: "帳號需為 3–30 位英數字" });
  if (pw.length < 8) back("/admin/users", { err: "密碼至少 8 碼" });
  if (await get("SELECT 1 FROM users WHERE username = ?", username)) back("/admin/users", { err: "帳號已存在" });
  await run("INSERT INTO users(username, password_hash, name, role, created_at) VALUES(?,?,?,?,?)", username, hashPassword(pw), str(fd, "name"), role, now());
  await audit(me, "user.create", username, role);
  back("/admin/users", { msg: `已建立帳號 ${username}` });
}

async function update(fd: FormData) {
  "use server";
  const me = await requireUser("admin");
  const id = int(fd, "id")!;
  const u = await get<User>("SELECT * FROM users WHERE id = ?", id);
  if (!u) back("/admin/users");
  const op = str(fd, "op");
  if (u.id === me.id && op !== "reset") back("/admin/users", { err: "不能停用或降級自己的帳號" });
  if (op === "toggle") await run("UPDATE users SET active = 1 - active WHERE id = ?", id);
  if (op === "role") await run("UPDATE users SET role = CASE role WHEN 'admin' THEN 'staff' ELSE 'admin' END WHERE id = ?", id);
  if (op === "reset") {
    const pw = str(fd, "password");
    if (pw.length < 8) back("/admin/users", { err: "新密碼至少 8 碼" });
    await run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword(pw), id);
  }
  await audit(me, `user.${op}`, u.username);
  back("/admin/users", { msg: "已更新" });
}

export default async function Users({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const users = await all<User>("SELECT id, username, name, role, active FROM users ORDER BY id");
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-bold">帳號權限</h1>
      <Flash msg={sp.msg} err={sp.err} />
      <p className="text-sm text-gray-600">管理員：全部功能。出貨人員：只能看訂單、出貨工作台（不能確認收款、不能改商品與設定）。</p>
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead><tr><th>帳號</th><th>姓名</th><th>角色</th><th>狀態</th><th>操作</th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td>{u.username}</td><td>{u.name}</td><td>{u.role === "admin" ? "管理員" : "出貨人員"}</td>
              <td>{u.active ? "啟用" : <span className="text-red-600">停用</span>}</td>
              <td className="space-y-1">
                <div className="flex gap-1">
                  <form action={update}><input type="hidden" name="id" value={u.id} /><button name="op" value="toggle" className="btn-outline btn-sm">{u.active ? "停用" : "啟用"}</button></form>
                  <form action={update}><input type="hidden" name="id" value={u.id} /><button name="op" value="role" className="btn-outline btn-sm">切換角色</button></form>
                </div>
                <form action={update} className="flex gap-1">
                  <input type="hidden" name="id" value={u.id} />
                  <input name="password" type="password" placeholder="新密碼" className="input py-1 text-xs" />
                  <button name="op" value="reset" className="btn-outline btn-sm">重設</button>
                </form>
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <form action={create} className="card grid gap-2 sm:grid-cols-5">
        <input name="username" placeholder="帳號" required className="input" />
        <input name="name" placeholder="姓名" className="input" />
        <input name="password" type="password" placeholder="密碼（8 碼以上）" required className="input" />
        <select name="role" className="input"><option value="staff">出貨人員</option><option value="admin">管理員</option></select>
        <button className="btn-primary">新增帳號</button>
      </form>
    </div>
  );
}
