import type { Metadata } from "next";
import { Cormorant, Noto_Serif_TC } from "next/font/google";
import "./globals.css";

// 開源字型（SIL Open Font License），由 next/font 在建置時下載並自架，不會連到 Google
const serifTC = Noto_Serif_TC({ weight: ["400", "500", "700"], display: "swap", preload: false, variable: "--font-serif-tc" });
const cormorant = Cormorant({ weight: ["500", "600"], subsets: ["latin"], display: "swap", preload: false, variable: "--font-cormorant" });

export const metadata: Metadata = {
  title: { default: "康速得藥局 線上商店", template: "%s｜康速得藥局" },
  description: "康速得藥局線上商店：保健食品線上購買，超商取貨。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // 前台的開場動畫腳本會在 <html> 上加 class（kd-js、kd-after…），所以略過這個元素的 hydration 屬性比對
    <html lang="zh-Hant" className={`h-full antialiased ${serifTC.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
