"use client";

export default function SelectAll() {
  return (
    <input type="checkbox" title="全選" onChange={(e) => {
      e.currentTarget.form?.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((c) => { c.checked = e.currentTarget.checked; });
    }} />
  );
}
