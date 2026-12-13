"use client";
import { useEffect, useRef } from "react";

export default function PostForm({ action, fields, label, auto }: { action: string; fields: Record<string, string>; label: string; auto?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (auto) ref.current?.submit(); }, [auto]);
  return (
    <form ref={ref} action={action} method="post">
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className="btn-primary w-full">{label}</button>
    </form>
  );
}
