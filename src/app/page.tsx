import { Suspense } from "react";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import ShopForm from "@/components/ShopForm";

async function Shop() {
  await connection();
  const items = await db.select().from(products).where(eq(products.active, true)).orderBy(products.id);
  if (items.length === 0) return <p className="text-stone-500">No merch available right now. Check back soon!</p>;
  return <ShopForm products={items} />;
}

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="text-4xl font-semibold tracking-tight">Get the merch</h1>
      <p className="mt-2 text-stone-600">Choose what you want, pay online, and pick it up in person.</p>
      <div className="mt-10">
        <Suspense fallback={<p className="text-stone-400">Loading…</p>}>
          <Shop />
        </Suspense>
      </div>
    </div>
  );
}
