import Link from "next/link";

/** 參考站的膠囊按鈕：文字＋箭頭，滑鼠移上去箭頭往右 50px（0.8s） */
export default function KdButton({ href, children, light, small }: { href: string; children: React.ReactNode; light?: boolean; small?: boolean }) {
  return (
    <Link href={href} className={`kd-btn${light ? " light" : ""}${small ? " small" : ""}`}>
      <span className="kd-btn-text">{children}</span>
      <i className="kd-angle" aria-hidden="true" />
    </Link>
  );
}
