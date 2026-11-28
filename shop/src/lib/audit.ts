import "server-only";
import { db, now, type Q } from "./db";
import type { User } from "./types";

export async function audit(user: User | null, action: string, target: string, detail?: unknown, q: Q = db) {
  await q.run(
    "INSERT INTO audit_logs(user_id, username, action, target, detail, created_at) VALUES(?,?,?,?,?,?)",
    user?.id ?? null, user?.username ?? "system", action, target,
    detail === undefined ? null : typeof detail === "string" ? detail : JSON.stringify(detail), now(),
  );
}
