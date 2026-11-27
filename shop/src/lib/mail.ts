import "server-only";
import nodemailer from "nodemailer";

/** 設定 SMTP_HOST 等環境變數才會寄信；未設定時只記錄在主控台 */
export async function sendMail(to: string, subject: string, text: string) {
  if (!to) return;
  if (!process.env.SMTP_HOST) {
    console.info(`[mail:skip] ${to} | ${subject}`);
    return;
  }
  try {
    const t = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    await t.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to, subject, text });
  } catch (e) {
    console.error("[mail:error]", e);
  }
}
