import { MarkPaths } from "./BrandMark";

/**
 * 載入畫面。動作對應參考站的四組：
 * 上組由下往上 110px、下組由上往下 110px（0.8s）、中間英文小字 scaleY 0→1（延遲 0.3s）、膠囊由右 20px 滑入（延遲 0.7s，0.5s linear）。
 * 圖形是康速得自己的：C 形標誌、直排店名、CONSULTANT PHARMACY、橘色膠囊。
 */
export default function Loader({ name }: { name: string }) {
  const chars = Array.from(name.replace(/藥局$/, "")).slice(0, 4);
  return (
    <div className="kd-loader" aria-hidden="true">
      <div className="kd-load-logo">
        <svg viewBox="0 0 120 310" width="120" fill="none">
          <g className="kd-l-circle">
            <rect x="86" y="196" width="24" height="64" rx="12" fill="var(--kd-orange)" transform="rotate(18 98 228)" />
            <rect x="86" y="228" width="24" height="32" fill="var(--kd-cream)" opacity=".7" transform="rotate(18 98 228)" />
          </g>
          <g className="kd-l-top">
            <g transform="translate(14 0) scale(1.7)"><MarkPaths /></g>
          </g>
          <g className="kd-l-bottom">
            {chars.map((ch, i) => (
              <text key={i} x="48" y={124 + i * 62} textAnchor="middle" fontSize="54" fontWeight="700" fill="var(--kd-ink)" fontFamily="var(--font-serif-tc), serif">{ch}</text>
            ))}
          </g>
          <g className="kd-l-text">
            <text x="98" y="84" fontSize="10" letterSpacing="2.4" fill="var(--kd-ink)" fontFamily="var(--font-cormorant), serif" style={{ writingMode: "vertical-rl" }}>CONSULTANT PHARMACY</text>
          </g>
        </svg>
      </div>
    </div>
  );
}
