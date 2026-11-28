import { headers } from "next/headers";
import { ecpayEnabled, mapForm } from "@/lib/ecpay";
import { getSettings } from "@/lib/settings";
import CheckoutForm from "./CheckoutForm";

export const metadata = { title: "結帳" };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const s = await getSettings();
  const ua = (await headers()).get("user-agent") || "";
  const mobile = /Mobile|Android|iPhone/i.test(ua);
  const enabled = ecpayEnabled();
  return (
    <CheckoutForm
      fees={{ UNIMARTC2C: Number(s.shipping_fee_UNIMARTC2C) || 0, FAMIC2C: Number(s.shipping_fee_FAMIC2C) || 0 }}
      freeThreshold={Number(s.free_shipping_threshold) || 0}
      paymentHours={Number(s.payment_hours) || 24}
      maps={enabled ? { UNIMARTC2C: mapForm("UNIMARTC2C", mobile), FAMIC2C: mapForm("FAMIC2C", mobile) } : null}
      initialStore={sp.storeId ? {
        storeType: sp.storeType === "FAMIC2C" ? "FAMIC2C" : "UNIMARTC2C",
        storeId: sp.storeId, storeName: sp.storeName || "", storeAddress: sp.storeAddress || "",
      } : null}
    />
  );
}
