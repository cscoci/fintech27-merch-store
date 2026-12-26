"use server";

import crypto from "node:crypto";
import { eq, and, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { orders, products, type OrderItem } from "@/db/schema";

export type CheckoutState = { error?: string };

// Shopper submits their cart. Prices always come from the database, never the browser.
export async function startCheckout(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const buyerName = String(formData.get("name") ?? "").trim();
  const buyerEmail = String(formData.get("email") ?? "").trim();
  if (!buyerName) return { error: "Please enter your name for pickup." };
  if (!/^\S+@\S+\.\S+$/.test(buyerEmail)) return { error: "Please enter a valid email." };

  const wanted = new Map<number, number>();
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("qty_")) continue;
    const id = Number(key.slice(4));
    const qty = Math.floor(Number(value));
    if (Number.isInteger(id) && qty > 0 && qty <= 99) wanted.set(id, qty);
  }
  if (wanted.size === 0) return { error: "Add at least one item." };

  const rows = await db
    .select()
    .from(products)
    .where(and(inArray(products.id, [...wanted.keys()]), eq(products.active, true)));

  const items: OrderItem[] = rows.map((p) => ({
    productId: p.id,
    name: p.name,
    priceCents: p.priceCents,
    quantity: wanted.get(p.id)!,
  }));
  if (items.length === 0) return { error: "Those items aren't available any more." };
  const totalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);

  const code = crypto.randomBytes(4).toString("hex").toUpperCase();
  await db.insert(orders).values({
    code,
    buyerName,
    buyerEmail,
    items,
    totalCents,
    status: "pending",
    createdAt: new Date(),
  });

  redirect(`/checkout/${code}`);
}

// PRACTICE ONLY: marks the order paid without charging anything.
// Phase 2 replaces this with Stripe Checkout + a webhook.
export async function completePracticePayment(code: string) {
  await db
    .update(orders)
    .set({ status: "paid", paidAt: new Date() })
    .where(and(eq(orders.code, code), eq(orders.status, "pending")));
  revalidatePath("/admin");
  redirect(`/order/${code}`);
}
