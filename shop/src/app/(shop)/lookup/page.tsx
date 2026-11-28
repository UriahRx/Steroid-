import { redirect } from "next/navigation";
import Flash from "@/components/Flash";
import { get } from "@/lib/db";

export const metadata = { title: "訂單查詢" };

async function lookup(fd: FormData) {
  "use server";
  const no = String(fd.get("no") || "").trim().toUpperCase();
  const phone = String(fd.get("phone") || "").replace(/[\s-]/g, "");
  const o = await get<{ order_no: string; access_token: string }>(
    "SELECT order_no, access_token FROM orders WHERE order_no = ? AND customer_phone = ?", no, phone);
  if (!o) redirect("/lookup?err=" + encodeURIComponent("查無訂單，請確認訂單編號與手機號碼"));
  redirect(`/orders/${o.order_no}?t=${o.access_token}`);
}

export default async function LookupPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-4 text-xl font-bold">訂單查詢</h1>
      <Flash err={sp.err} />
      <form action={lookup} className="card space-y-3">
        <div><label htmlFor="no" className="label">訂單編號</label><input id="no" name="no" required autoComplete="off" autoCapitalize="characters" spellCheck={false} className="input" placeholder="K2611270xxxx" /></div>
        <div><label htmlFor="phone" className="label">下單手機</label><input id="phone" name="phone" type="tel" required autoComplete="tel-national" className="input" /></div>
        <button className="btn-primary w-full">查詢</button>
      </form>
    </div>
  );
}
