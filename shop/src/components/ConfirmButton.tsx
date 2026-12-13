"use client";
import { useId, useRef } from "react";

/**
 * 危險操作確認：原生 <dialog> 模態視窗（取代 window.confirm）。
 * 「確認」按鈕仍在外層 <form> 裡，按下即送出原表單；預設焦點在「取消」。
 */
export default function ConfirmButton({ message, className, children, name, value }: {
  message: string; className?: string; children: React.ReactNode; name?: string; value?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>{children}</button>
      <dialog ref={ref} aria-labelledby={titleId} className="confirm-dialog m-auto w-[min(92vw,24rem)] rounded-xl p-5 shadow-xl backdrop:bg-black/40">
        <h1 id={titleId} className="mb-4 text-base font-bold text-gray-800">{message}</h1>
        <div className="flex justify-end gap-2">
          <button type="button" autoFocus className="btn-outline" onClick={() => ref.current?.close()}>取消</button>
          <button type="submit" name={name} value={value} className="btn-primary" onClick={() => ref.current?.close()}>確認</button>
        </div>
      </dialog>
    </>
  );
}
