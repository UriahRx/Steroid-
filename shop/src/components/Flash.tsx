export default function Flash({ msg, err }: { msg?: string | string[]; err?: string | string[] }) {
  const m = Array.isArray(msg) ? msg[0] : msg;
  const e = Array.isArray(err) ? err[0] : err;
  if (!m && !e) return null;
  return (
    <div className={`mb-4 rounded-lg px-4 py-3 text-sm whitespace-pre-line ${e ? "bg-red-50 text-red-700 border border-red-200" : "bg-green-50 text-green-700 border border-green-200"}`}>
      {e || m}
    </div>
  );
}
