"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { orders, productImages, products } from "@/db/schema";
import { clearAdminCookie, isAdmin, passwordMatches, setAdminCookie } from "@/lib/admin-auth";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!process.env.ADMIN_PASSWORD) return { error: "ADMIN_PASSWORD is not set on the server." };
  if (!passwordMatches(String(formData.get("password") ?? ""))) return { error: "Wrong password." };
  await setAdminCookie();
  redirect("/admin");
}

export async function logout() {
  await clearAdminCookie();
  redirect("/admin");
}

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Not authorized");
}

function parsePrice(value: FormDataEntryValue | null) {
  const dollars = Number(String(value ?? "").replace(/[$,\s]/g, ""));
  if (!Number.isFinite(dollars) || dollars < 0.5 || dollars > 10000) return null;
  return Math.round(dollars * 100);
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// Saves an uploaded photo for a product, if one was chosen. Returns the new image version or undefined.
async function savePhoto(productId: number, file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return undefined;
  if (file.size > MAX_PHOTO_BYTES || !PHOTO_TYPES.includes(file.type)) return undefined;
  const data = Buffer.from(await file.arrayBuffer());
  await db
    .insert(productImages)
    .values({ productId, data, contentType: file.type })
    .onConflictDoUpdate({ target: productImages.productId, set: { data, contentType: file.type } });
  return Date.now();
}

export async function saveProduct(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const priceCents = parsePrice(formData.get("price"));
  const active = formData.get("active") === "on";
  if (!name || priceCents === null) return;
  let imageVersion: number | null | undefined = await savePhoto(id, formData.get("photo"));
  if (imageVersion === undefined && formData.get("removePhoto") === "on") {
    await db.delete(productImages).where(eq(productImages.productId, id));
    imageVersion = null;
  }
  await db
    .update(products)
    .set({ name, description, priceCents, active, ...(imageVersion !== undefined && { imageVersion }) })
    .where(eq(products.id, id));
  revalidatePath("/", "layout");
}

export async function addProduct(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const priceCents = parsePrice(formData.get("price"));
  if (!name || priceCents === null) return;
  const [created] = await db
    .insert(products)
    .values({ name, description, priceCents, active: true })
    .returning({ id: products.id });
  const imageVersion = await savePhoto(created.id, formData.get("photo"));
  if (imageVersion) await db.update(products).set({ imageVersion }).where(eq(products.id, created.id));
  revalidatePath("/", "layout");
}

export async function setPickedUp(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const pickedUp = formData.get("pickedUp") === "true";
  await db
    .update(orders)
    .set(pickedUp ? { status: "picked_up", pickedUpAt: new Date() } : { status: "paid", pickedUpAt: null })
    .where(eq(orders.id, id));
  revalidatePath("/admin");
}
