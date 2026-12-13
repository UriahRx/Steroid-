/** 康速得標誌：青綠色 C 形圓環＋橘色圓角十字（取自店家自己的招牌） */
export function MarkPaths() {
  return (
    <>
      <path d="M31.03 28.62A14 14 0 1 1 31.03 11.38" fill="none" stroke="var(--kd-teal)" strokeWidth="6" strokeLinecap="round" />
      <g fill="var(--kd-orange-bright)">
        <circle cx="20" cy="14.6" r="4.6" /><circle cx="20" cy="25.4" r="4.6" />
        <circle cx="14.6" cy="20" r="4.6" /><circle cx="25.4" cy="20" r="4.6" />
        <rect x="15.2" y="15.2" width="9.6" height="9.6" />
      </g>
    </>
  );
}

export default function BrandMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden="true">
      <MarkPaths />
    </svg>
  );
}
