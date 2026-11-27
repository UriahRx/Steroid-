import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "./db";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

/** 儲存上傳圖片，回傳對外路徑 /uploads/xxx */
export async function saveImage(file: File): Promise<string> {
  const ext = EXT[file.type];
  if (!ext) throw new Error("只接受 JPG / PNG / WebP / GIF 圖片");
  if (file.size > 5 * 1024 * 1024) throw new Error("單張圖片需小於 5MB");
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}

export async function deleteImage(publicPath: string) {
  const name = path.basename(publicPath);
  await fs.rm(path.join(UPLOAD_DIR, name), { force: true });
}
