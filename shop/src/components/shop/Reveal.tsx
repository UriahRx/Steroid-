import type { CSSProperties, ReactNode } from "react";

/** 捲動進場包裝：origin 與 delay 照參考站 ScrollReveal 設定 */
export default function Reveal({ from = "bottom", delay = 0, className, children, as: Tag = "div" }: {
  from?: "top" | "bottom" | "left" | "right"; delay?: number; className?: string; children: ReactNode; as?: "div" | "section" | "li";
}) {
  return <Tag data-reveal={from} className={className} style={delay ? ({ "--d": `${delay}ms` } as CSSProperties) : undefined}>{children}</Tag>;
}
