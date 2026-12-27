import { sqliteTable, integer, text, blob } from "drizzle-orm/sqlite-core";

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  priceCents: integer("price_cents").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  // Changes whenever the photo changes, so browsers fetch the new one. Null = no photo.
  imageVersion: integer("image_version"),
});

// Photos live in their own table so listing products never loads image bytes.
export const productImages = sqliteTable("product_images", {
  productId: integer("product_id").primaryKey(),
  data: blob("data", { mode: "buffer" }).notNull(),
  contentType: text("content_type").notNull(),
});

export type OrderItem = { productId: number; name: string; priceCents: number; quantity: number };

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  buyerName: text("buyer_name").notNull(),
  buyerEmail: text("buyer_email").notNull(),
  items: text("items", { mode: "json" }).$type<OrderItem[]>().notNull(),
  totalCents: integer("total_cents").notNull(),
  status: text("status", { enum: ["pending", "paid", "picked_up"] }).notNull().default("pending"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  paidAt: integer("paid_at", { mode: "timestamp" }),
  pickedUpAt: integer("picked_up_at", { mode: "timestamp" }),
  stripeSessionId: text("stripe_session_id"),
});

export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
