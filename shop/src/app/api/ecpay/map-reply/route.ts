import { ecpayConfig } from "@/lib/ecpay";

export const dynamic = "force-dynamic";

/** 綠界電子地圖選店後，瀏覽器會 POST 回這裡 */
export async function POST(req: Request) {
  const fd = await req.formData();
  const u = new URLSearchParams({
    storeType: String(fd.get("LogisticsSubType") || fd.get("ExtraData") || ""),
    storeId: String(fd.get("CVSStoreID") || ""),
    storeName: String(fd.get("CVSStoreName") || ""),
    storeAddress: String(fd.get("CVSAddress") || ""),
  });
  const base = ecpayConfig().publicUrl || new URL(req.url).origin;
  return Response.redirect(`${base}/checkout?${u}`, 303);
}
