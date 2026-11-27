import "server-only";
import { run, now } from "./db";
import type { User } from "./types";

export function audit(user: User | null, action: string, target: string, detail?: unknown) {
  run(
    "INSERT INTO audit_logs(user_id, username, action, target, detail, created_at) VALUES(?,?,?,?,?,?)",
    user?.id ?? null, user?.username ?? "system", action, target,
    detail === undefined ? null : typeof detail === "string" ? detail : JSON.stringify(detail), now(),
  );
}
