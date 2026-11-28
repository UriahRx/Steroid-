import { verifyMac } from "@/lib/ecpay";
import { applyLogisticsNotify } from "@/lib/orders";

export const dynamic = "force-dynamic";

/** 綠界物流狀態主動通知（Server to Server） */
export async function POST(req: Request) {
  const fd = await req.formData();
  const p: Record<string, string> = {};
  for (const [k, v] of fd) p[k] = String(v);
  if (!verifyMac(p)) return new Response("0|CheckMacValue Error", { status: 400 });
  await applyLogisticsNotify(p);
  return new Response("1|OK");
}
