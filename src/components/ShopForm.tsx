"use client";

import { useActionState, useState } from "react";
import { startCheckout, type CheckoutState } from "@/app/actions";
import type { Product } from "@/db/schema";
import { formatMoney } from "@/lib/money";

export default function ShopForm({ products }: { products: Product[] }) {
  const [qty, setQty] = useState<Record<number, number>>({});
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, {});

  const change = (id: number, delta: number) =>
    setQty((q) => ({ ...q, [id]: Math.min(99, Math.max(0, (q[id] ?? 0) + delta)) }));

  const total = products.reduce((sum, p) => sum + p.priceCents * (qty[p.id] ?? 0), 0);
  const count = Object.values(qty).reduce((a, b) => a + b, 0);

  return (
    <form action={action} className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <div className="grid gap-4 sm:grid-cols-2">
        {products.map((p) => (
          <div key={p.id} className="rounded-xl border border-stone-200 bg-white p-5">
            {p.imageVersion ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/product-image/${p.id}?v=${p.imageVersion}`} alt={p.name}
                className="aspect-[4/3] w-full rounded-lg bg-white object-contain" />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-stone-100 text-4xl font-semibold text-stone-300">
                {p.name.slice(0, 1)}
              </div>
            )}
            <div className="mt-4 flex items-start justify-between gap-2">
              <div>
                <h2 className="font-medium">{p.name}</h2>
                {p.description && <p className="text-sm text-stone-500">{p.description}</p>}
              </div>
              <span className="font-medium">{formatMoney(p.priceCents)}</span>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <button type="button" onClick={() => change(p.id, -1)} aria-label={`Remove one ${p.name}`}
                className="h-9 w-9 rounded-full border border-stone-300 text-lg hover:bg-stone-100">−</button>
              <span className="w-6 text-center tabular-nums">{qty[p.id] ?? 0}</span>
              <button type="button" onClick={() => change(p.id, 1)} aria-label={`Add one ${p.name}`}
                className="h-9 w-9 rounded-full border border-stone-300 text-lg hover:bg-stone-100">+</button>
              <input type="hidden" name={`qty_${p.id}`} value={qty[p.id] ?? 0} />
            </div>
          </div>
        ))}
      </div>

      <aside className="h-fit rounded-xl border border-stone-200 bg-white p-6 lg:sticky lg:top-6">
        <h2 className="font-medium">Your order</h2>
        <ul className="mt-3 space-y-1 text-sm text-stone-600">
          {products.filter((p) => qty[p.id]).map((p) => (
            <li key={p.id} className="flex justify-between">
              <span>{qty[p.id]} × {p.name}</span>
              <span>{formatMoney(p.priceCents * qty[p.id])}</span>
            </li>
          ))}
          {count === 0 && <li>Nothing yet. Use + to add items.</li>}
        </ul>
        <div className="mt-4 flex justify-between border-t border-stone-200 pt-4 font-medium">
          <span>Total</span><span>{formatMoney(total)}</span>
        </div>

        <label className="mt-6 block text-sm font-medium">Name for pickup
          <input name="name" required autoComplete="name"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal" />
        </label>
        <label className="mt-3 block text-sm font-medium">Email
          <input name="email" type="email" required autoComplete="email"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal" />
        </label>

        {state.error && <p className="mt-3 text-sm text-red-600">{state.error}</p>}

        <button type="submit" disabled={count === 0 || pending}
          className="mt-5 w-full rounded-lg bg-stone-900 py-3 font-medium text-white hover:bg-stone-700 disabled:opacity-40">
          {pending ? "Starting checkout…" : "Checkout"}
        </button>
      </aside>
    </form>
  );
}
