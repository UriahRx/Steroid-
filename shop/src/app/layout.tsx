import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "康速得藥局 線上商店", template: "%s｜康速得藥局" },
  description: "康速得藥局線上商店：保健食品線上購買，超商取貨。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
