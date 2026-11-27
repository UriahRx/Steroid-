import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { get, run, now } from "./db";
import { getSecret, setSetting } from "./settings";
import type { Role, User } from "./types";

const COOKIE = "admin_session";
const MAX_AGE = 60 * 60 * 12; // 12 小時

export function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
export function verifyPassword(pw: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const h = crypto.scryptSync(pw, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return expected.length === h.length && crypto.timingSafeEqual(h, expected);
}

function secret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  let s = getSecret("_session_secret");
  if (!s) {
    s = crypto.randomBytes(32).toString("hex");
    setSetting("_session_secret", s);
  }
  return s;
}
const sign = (v: string) => crypto.createHmac("sha256", secret()).update(v).digest("base64url");

/** 第一次啟動時建立管理員帳號 */
export function ensureAdminUser() {
  const c = get<{ n: number }>("SELECT COUNT(*) AS n FROM users");
  if (c && c.n > 0) return;
  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD || "changeme";
  run(
    "INSERT INTO users(username, password_hash, name, role, created_at) VALUES(?,?,?,?,?)",
    username, hashPassword(password), "管理員", "admin", now(),
  );
  if (!process.env.ADMIN_PASSWORD) console.warn(`[shop] 已建立預設管理員 ${username} / changeme，請登入後立即修改密碼`);
}

export async function login(username: string, password: string): Promise<User | null> {
  ensureAdminUser();
  const u = get<User & { password_hash: string }>("SELECT * FROM users WHERE username = ? AND active = 1", username);
  if (!u || !verifyPassword(password, u.password_hash)) return null;
  const payload = `${u.id}.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
  return u;
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const payload = `${parts[0]}.${parts[1]}`;
  const sig = Buffer.from(parts[2]);
  const exp = Buffer.from(sign(payload));
  if (sig.length !== exp.length || !crypto.timingSafeEqual(sig, exp)) return null;
  if (Number(parts[1]) < Date.now() / 1000) return null;
  const u = get<User>("SELECT id, username, name, role, active FROM users WHERE id = ? AND active = 1", Number(parts[0]));
  return u ?? null;
}

/** 頁面與 Server Action 用：未登入導向登入頁；權限不足丟錯 */
export async function requireUser(role?: Role): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/admin/login");
  if (role === "admin" && u.role !== "admin") redirect("/admin?denied=1");
  return u;
}
