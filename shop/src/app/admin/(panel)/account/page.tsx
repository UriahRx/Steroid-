import Flash from "@/components/Flash";
import { audit } from "@/lib/audit";
import { hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { back, str } from "@/lib/nav";

async function change(fd: FormData) {
  "use server";
  const me = await requireUser();
  const row = (await get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", me.id))!;
  if (!verifyPassword(str(fd, "old"), row.password_hash)) back("/admin/account", { err: "目前密碼錯誤" });
  const pw = str(fd, "new");
  if (pw.length < 8) back("/admin/account", { err: "新密碼至少 8 碼" });
  if (pw !== str(fd, "confirm")) back("/admin/account", { err: "兩次輸入的新密碼不一致" });
  await run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword(pw), me.id);
  await audit(me, "user.password", me.username);
  back("/admin/account", { msg: "密碼已更新" });
}

export default async function Account({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  return (
    <form action={change} className="card max-w-sm space-y-3">
      <h1 className="text-xl font-bold">修改密碼</h1>
      <Flash msg={sp.msg} err={sp.err} />
      <div><label className="label">目前密碼</label><input name="old" type="password" required className="input" /></div>
      <div><label className="label">新密碼（8 碼以上）</label><input name="new" type="password" required className="input" /></div>
      <div><label className="label">再次輸入新密碼</label><input name="confirm" type="password" required className="input" /></div>
      <button className="btn-primary w-full">更新密碼</button>
    </form>
  );
}
