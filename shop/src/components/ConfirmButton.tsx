"use client";

export default function ConfirmButton({ message, className, children, name, value }: {
  message: string; className?: string; children: React.ReactNode; name?: string; value?: string;
}) {
  return (
    <button name={name} value={value} className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
