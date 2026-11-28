import { redirect } from "next/navigation";
import Flash from "@/components/Flash";
import { audit } from "@/lib/audit";
import { currentUser, ensureAdminUser, login } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "後台登入", robots: { index: false } };

async function doLogin(fd: FormData) {
  "use server";
  const u = await login(String(fd.get("username") || "").trim(), String(fd.get("password") || ""));
  if (!u) {
    await new Promise((r) => setTimeout(r, 800));
    redirect("/admin/login?err=" + encodeURIComponent("帳號或密碼錯誤"));
  }
  await audit(u, "auth.login", u.username);
  redirect("/admin");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await ensureAdminUser();
  if (await currentUser()) redirect("/admin");
  const sp = await searchParams;
  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <form action={doLogin} className="card w-full max-w-sm space-y-4">
        <h1 className="text-center text-xl font-bold text-brand">康速得藥局 管理後台</h1>
        <Flash err={sp.err} />
        <div><label htmlFor="username" className="label">帳號</label><input id="username" name="username" required className="input" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} /></div>
        <div><label htmlFor="password" className="label">密碼</label><input id="password" name="password" type="password" required className="input" autoComplete="current-password" /></div>
        <button className="btn-primary w-full">登入</button>
      </form>
    </div>
  );
}
