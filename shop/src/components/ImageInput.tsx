"use client";
import { useState } from "react";

// Vercel 單次請求上限約 4.5MB，送出前先在瀏覽器檢查
const LIMIT = 4 * 1024 * 1024;

export default function ImageInput({ name, multiple }: { name: string; multiple?: boolean }) {
  const [err, setErr] = useState("");
  return (
    <div>
      <input type="file" name={name} multiple={multiple} accept="image/jpeg,image/png,image/webp,image/gif" className="input"
        onChange={(e) => {
          const total = Array.from(e.target.files ?? []).reduce((s, f) => s + f.size, 0);
          if (total > LIMIT) {
            setErr(`檔案合計 ${(total / 1024 / 1024).toFixed(1)}MB，超過 4MB 上限，請縮小圖片或分次上傳`);
            e.target.value = "";
          } else setErr("");
        }} />
      {err && <p className="mt-1 text-sm text-red-600">{err}</p>}
    </div>
  );
}
