import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { UPLOAD_DIR } from "./db";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
// 有 Vercel Blob 金鑰就存雲端，否則存本機磁碟（本機開發用）
const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

/** 儲存上傳圖片，回傳圖片網址 */
export async function saveImage(file: File): Promise<string> {
  const ext = EXT[file.type];
  if (!ext) throw new Error("只接受 JPG / PNG / WebP / GIF 圖片");
  if (file.size > 4 * 1024 * 1024) throw new Error("單張圖片需小於 4MB");
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  if (useBlob()) {
    const blob = await put(`products/${name}`, file, { access: "public", contentType: file.type });
    return blob.url;
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}

export async function deleteImage(url: string) {
  try {
    if (url.startsWith("http")) { if (useBlob()) await del(url); return; }
    await fs.rm(path.join(UPLOAD_DIR, path.basename(url)), { force: true });
  } catch (e) {
    console.error("[deleteImage]", e);
  }
}
