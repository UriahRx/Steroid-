"use client";
import { useState } from "react";

export default function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="flex aspect-square items-center justify-center rounded-xl bg-gray-100 text-gray-400">無圖片</div>;
  return (
    <div className="space-y-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={images[i]} alt={name} fetchPriority="high" className="aspect-square w-full rounded-xl border border-gray-200 bg-white object-contain" />
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((src, idx) => (
            <button key={src} onClick={() => setI(idx)} className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${idx === i ? "border-brand" : "border-transparent"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
