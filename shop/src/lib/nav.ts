import { redirect } from "next/navigation";

/** Server Action 用：帶訊息導回頁面 */
export function back(path: string, opts: { msg?: string; err?: string } = {}): never {
  const u = new URL(path, "http://x");
  if (opts.msg) u.searchParams.set("msg", opts.msg);
  if (opts.err) u.searchParams.set("err", opts.err);
  redirect(u.pathname + u.search);
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const int = (fd: FormData, k: string) => {
  const v = str(fd, k);
  if (v === "") return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? n : null;
};
