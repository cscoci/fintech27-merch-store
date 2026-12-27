import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderByCode } from "@/lib/orders";
import { formatMoney } from "@/lib/money";
import { confirmSession } from "@/lib/stripe";

async function Confirmation({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { code } = await params;
  const { session_id } = await searchParams;
  let order = await getOrderByCode(code);
  if (!order) notFound();

  // Back from Stripe: ask Stripe directly whether this order was paid.
  if (order.status === "pending" && typeof session_id === "string") {
    if (await confirmSession(session_id)) order = (await getOrderByCode(code))!;
  }

  if (order.status === "pending") {
    return (
      <div className="text-center">
        <h1 className="text-2xl font-semibold">This order isn&apos;t paid yet</h1>
        <Link href={`/checkout/${order.code}`} className="mt-4 inline-block underline">Go to checkout</Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-8">
      <p className="text-sm font-medium text-emerald-700">
        {order.status === "picked_up" ? "Picked up ✓" : "Payment received ✓"}
      </p>
      <h1 className="mt-2 text-3xl font-semibold">Thanks, {order.buyerName}!</h1>
      <p className="mt-2 text-stone-600">Show this pickup code when you collect your merch:</p>
      <p className="mt-4 rounded-lg bg-stone-100 py-4 text-center font-mono text-3xl tracking-widest">{order.code}</p>
      <ul className="mt-6 space-y-1 text-sm">
        {order.items.map((i) => (
          <li key={i.productId} className="flex justify-between">
            <span>{i.quantity} × {i.name}</span><span>{formatMoney(i.priceCents * i.quantity)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between border-t border-stone-200 pt-4 font-medium">
        <span>Paid</span><span>{formatMoney(order.totalCents)}</span>
      </div>
      <p className="mt-6 text-xs text-stone-400">Bookmark this page or screenshot the code.</p>
    </div>
  );
}

export default function OrderPage(props: PageProps<"/order/[code]">) {
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <Suspense fallback={<p className="text-stone-400">Loading…</p>}>
        <Confirmation params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
