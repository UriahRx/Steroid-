import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { fmtTime } from "@/lib/format";

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("admin");
  const sp = await searchParams;
  const q = sp.q?.trim();
  const rows = await all<{ id: number; username: string; action: string; target: string; detail: string | null; created_at: string }>(
    `SELECT * FROM audit_logs ${q ? "WHERE username LIKE ? OR action LIKE ? OR target LIKE ?" : ""} ORDER BY id DESC LIMIT 500`,
    ...(q ? [`%${q}%`, `%${q}%`, `%${q}%`] : []));
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">操作紀錄</h1>
      <form><input name="q" defaultValue={q} placeholder="人員／動作／訂單號" className="input w-64" /></form>
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead><tr><th>時間</th><th>人員</th><th>動作</th><th>對象</th><th>內容</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><td className="whitespace-nowrap">{fmtTime(r.created_at)}</td><td>{r.username}</td><td>{r.action}</td><td>{r.target}</td><td className="max-w-md break-all text-xs text-gray-600">{r.detail}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
