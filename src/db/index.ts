import "server-only";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "store.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const globalForDb = globalThis as unknown as { sqlite?: Database.Database };
const sqlite = globalForDb.sqlite ?? new Database(dbPath);
globalForDb.sqlite = sqlite;
sqlite.pragma("journal_mode = WAL");

// Create tables on first run (keeps setup to zero steps).
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price_cents INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    buyer_name TEXT NOT NULL,
    buyer_email TEXT NOT NULL,
    items TEXT NOT NULL,
    total_cents INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at INTEGER NOT NULL,
    paid_at INTEGER,
    picked_up_at INTEGER
  );
`);

// Photo support (added after launch): add the column/table if missing.
const productCols = sqlite.prepare("PRAGMA table_info(products)").all() as { name: string }[];
if (!productCols.some((c) => c.name === "image_version")) {
  sqlite.exec("ALTER TABLE products ADD COLUMN image_version INTEGER");
}
const orderCols = sqlite.prepare("PRAGMA table_info(orders)").all() as { name: string }[];
if (!orderCols.some((c) => c.name === "stripe_session_id")) {
  sqlite.exec("ALTER TABLE orders ADD COLUMN stripe_session_id TEXT");
}
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS product_images (
    product_id INTEGER PRIMARY KEY,
    data BLOB NOT NULL,
    content_type TEXT NOT NULL
  );
`);

// Seed placeholder products the first time.
const { n } = sqlite.prepare("SELECT COUNT(*) AS n FROM products").get() as { n: number };
if (n === 0) {
  const insert = sqlite.prepare("INSERT INTO products (name, description, price_cents) VALUES (?, ?, ?)");
  insert.run("T-shirt", "Soft cotton tee", 2500);
  insert.run("Mug", "12 oz ceramic mug", 1500);
  insert.run("Sticker", "Die-cut vinyl sticker", 300);
}

export const db = drizzle(sqlite, { schema });
