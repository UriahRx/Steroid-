import "server-only";
import fs from "node:fs";
import path from "node:path";
import { createClient, type Client, type InValue, type Transaction } from "@libsql/client";

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'staff',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  price INTEGER NOT NULL,
  compare_price INTEGER,
  sku TEXT,
  barcode TEXT,
  short_desc TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  ingredients TEXT NOT NULL DEFAULT '',
  usage TEXT NOT NULL DEFAULT '',
  caution TEXT NOT NULL DEFAULT '',
  health_food_cert TEXT NOT NULL DEFAULT '',
  weight_g INTEGER,
  stock INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  status TEXT NOT NULL DEFAULT 'draft',
  publish_at TEXT,
  unpublish_at TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS inventory_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  change INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref TEXT,
  user_id INTEGER,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT NOT NULL UNIQUE,
  access_token TEXT NOT NULL,
  status TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  store_type TEXT NOT NULL,
  store_id TEXT NOT NULL,
  store_name TEXT NOT NULL,
  store_address TEXT NOT NULL DEFAULT '',
  subtotal INTEGER NOT NULL,
  shipping_fee INTEGER NOT NULL,
  total INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  payment_ref TEXT,
  payment_reported_at TEXT,
  payment_reject_reason TEXT,
  paid_at TEXT,
  paid_by INTEGER,
  expires_at TEXT NOT NULL,
  shipped_at TEXT,
  completed_at TEXT,
  cancelled_at TEXT,
  cancel_reason TEXT,
  internal_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER,
  name TEXT NOT NULL,
  sku TEXT,
  price INTEGER NOT NULL,
  qty INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS shipments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  logistics_id TEXT,
  payment_no TEXT,
  validation_no TEXT,
  tracking_code TEXT,
  status_code TEXT,
  status_msg TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  username TEXT,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT,
  created_at TEXT NOT NULL
);
`;


/**
 * 資料庫：
 * - 正式環境（Vercel）：Turso 雲端資料庫，設定 TURSO_DATABASE_URL / TURSO_AUTH_TOKEN
 * - 本機開發：自動使用 data/shop.db 檔案
 */
function makeClient(): Client {
  const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL;
  if (url) return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  return createClient({ url: "file:" + path.join(DATA_DIR, "shop.db") });
}

const g = globalThis as unknown as { __shopDb?: Client; __shopReady?: Promise<void> };
const client: Client = g.__shopDb ?? (g.__shopDb = makeClient());
function ready() {
  return (g.__shopReady ??= client.executeMultiple(SCHEMA).catch((e) => { g.__shopReady = undefined; throw e; }));
}

export const now = () => new Date().toISOString();

type P = InValue;
type Row = Record<string, unknown>;
export interface Q {
  all<T = Row>(sql: string, ...params: P[]): Promise<T[]>;
  get<T = Row>(sql: string, ...params: P[]): Promise<T | undefined>;
  run(sql: string, ...params: P[]): Promise<{ changes: number; lastInsertRowid: number }>;
}

function makeQ(exec: Client | Transaction, wait: boolean): Q {
  const ex = async (sql: string, args: P[]) => {
    if (wait) await ready();
    return exec.execute({ sql, args });
  };
  const toObj = (cols: string[], r: Record<number, unknown>) => Object.fromEntries(cols.map((c, i) => [c, r[i]]));
  return {
    async all<T>(sql: string, ...params: P[]) {
      const rs = await ex(sql, params);
      return rs.rows.map((r) => toObj(rs.columns, r as unknown as Record<number, unknown>)) as T[];
    },
    async get<T>(sql: string, ...params: P[]) {
      const rs = await ex(sql, params);
      return rs.rows[0] ? (toObj(rs.columns, rs.rows[0] as unknown as Record<number, unknown>) as T) : undefined;
    },
    async run(sql: string, ...params: P[]) {
      const rs = await ex(sql, params);
      return { changes: rs.rowsAffected, lastInsertRowid: Number(rs.lastInsertRowid ?? 0) };
    },
  };
}

export const db: Q = makeQ(client, true);
export const all = db.all;
export const get = db.get;
export const run = db.run;

/** 寫入交易：fn 內只能使用傳入的 q */
export async function tx<T>(fn: (q: Q) => Promise<T>): Promise<T> {
  await ready();
  const t = await client.transaction("write");
  try {
    const r = await fn(makeQ(t, false));
    await t.commit();
    return r;
  } catch (e) {
    await t.rollback().catch(() => {});
    throw e;
  } finally {
    t.close();
  }
}
