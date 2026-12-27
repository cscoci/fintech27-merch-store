import { Suspense } from "react";
import { desc, ne } from "drizzle-orm";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { isAdmin } from "@/lib/admin-auth";
import { formatMoney } from "@/lib/money";
import LoginForm from "./LoginForm";
import { addProduct, logout, saveProduct, setPickedUp } from "./actions";

const input = "rounded-lg border border-stone-300 px-2 py-1.5 text-sm";

async function Dashboard() {
  if (!(await isAdmin())) return <LoginForm />;

  const allProducts = await db.select().from(products).orderBy(products.id);
  const paidOrders = await db.select().from(orders).where(ne(orders.status, "pending")).orderBy(desc(orders.id));

  const waiting = paidOrders.filter((o) => o.status === "paid");
  const toHandOut = new Map<string, number>();
  for (const o of waiting) for (const i of o.items) toHandOut.set(i.name, (toHandOut.get(i.name) ?? 0) + i.quantity);
  const revenue = paidOrders.reduce((s, o) => s + o.totalCents, 0);

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">Admin</h1>
        <form action={logout}><button className="text-sm text-stone-500 hover:text-stone-900">Log out</button></form>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <Stat label="Paid orders" value={String(paidOrders.length)} />
        <Stat label="Waiting for pickup" value={String(waiting.length)} />
        <Stat label="Revenue" value={formatMoney(revenue)} />
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="font-medium">Items to hand out</h2>
        {toHandOut.size === 0 ? (
          <p className="mt-2 text-sm text-stone-500">Nothing waiting.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-3">
            {[...toHandOut].map(([name, n]) => (
              <li key={name} className="rounded-lg bg-stone-100 px-3 py-2 text-sm"><strong>{n}</strong> × {name}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="font-medium">Orders</h2>
        {paidOrders.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">No paid orders yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-stone-500">
                <tr><th className="py-2 pr-4">Code</th><th className="pr-4">Name</th><th className="pr-4">Items</th><th className="pr-4">Total</th><th className="pr-4">Paid</th><th>Pickup</th></tr>
              </thead>
              <tbody>
                {paidOrders.map((o) => (
                  <tr key={o.id} className="border-t border-stone-100 align-top">
                    <td className="py-3 pr-4 font-mono">{o.code}</td>
                    <td className="pr-4">{o.buyerName}<span className="block text-stone-400">{o.buyerEmail}</span></td>
                    <td className="pr-4">{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</td>
                    <td className="pr-4">{formatMoney(o.totalCents)}</td>
                    <td className="pr-4 text-stone-500">{o.paidAt?.toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td>
                      <form action={setPickedUp}>
                        <input type="hidden" name="id" value={o.id} />
                        <input type="hidden" name="pickedUp" value={o.status === "paid" ? "true" : "false"} />
                        <button className={o.status === "paid"
                          ? "rounded-lg bg-stone-900 px-3 py-1.5 text-white"
                          : "rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-800"}>
                          {o.status === "paid" ? "Mark picked up" : "Picked up ✓"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="font-medium">Products &amp; prices</h2>
        <div className="mt-3 space-y-3">
          {allProducts.map((p) => (
            <form key={p.id} action={saveProduct} className="flex flex-wrap items-center gap-2 border-b border-stone-100 pb-3">
              <input type="hidden" name="id" value={p.id} />
              {p.imageVersion ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/product-image/${p.id}?v=${p.imageVersion}`} alt="" className="h-12 w-12 rounded-md border border-stone-200 bg-white object-contain" />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-md bg-stone-100 text-xs text-stone-400">No photo</span>
              )}
              <input name="name" defaultValue={p.name} required aria-label="Name" className={`${input} w-36`} />
              <input name="description" defaultValue={p.description} aria-label="Description" className={`${input} w-56`} />
              <span className="text-sm text-stone-500">$</span>
              <input name="price" defaultValue={(p.priceCents / 100).toFixed(2)} inputMode="decimal" aria-label="Price in dollars" className={`${input} w-20`} />
              <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="active" defaultChecked={p.active} /> On sale</label>
              <label className="text-sm text-stone-600">{p.imageVersion ? "Replace photo" : "Add photo"}
                <input type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/gif" className="ml-2 w-52 text-xs" />
              </label>
              {p.imageVersion ? (
                <label className="flex items-center gap-1 text-sm text-stone-600"><input type="checkbox" name="removePhoto" /> Remove photo</label>
              ) : null}
              <button className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100">Save</button>
            </form>
          ))}
        </div>
        <form action={addProduct} className="mt-6 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
          <input name="name" placeholder="New item name" required className={`${input} w-36`} />
          <input name="description" placeholder="Description" className={`${input} w-56`} />
          <span className="text-sm text-stone-500">$</span>
          <input name="price" placeholder="0.00" required inputMode="decimal" aria-label="Price in dollars" className={`${input} w-20`} />
          <label className="text-sm text-stone-600">Photo
            <input type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/gif" className="ml-2 w-52 text-xs" />
          </label>
          <button className="rounded-lg bg-stone-900 px-3 py-1.5 text-sm text-white">Add item</button>
        </form>
        <p className="mt-2 text-xs text-stone-400">Prices between $0.50 and $10,000 (Stripe&apos;s minimum is $0.50). Photos: JPG, PNG, WebP or GIF, up to 5 MB. Choose a photo, then click Save.</p>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <Suspense fallback={<p className="text-stone-400">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </div>
  );
}
