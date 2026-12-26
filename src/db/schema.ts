import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  priceCents: integer("price_cents").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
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
});

export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
