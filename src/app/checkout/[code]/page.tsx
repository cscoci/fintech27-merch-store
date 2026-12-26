import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getOrderByCode } from "@/lib/orders";
import { formatMoney } from "@/lib/money";
import { completePracticePayment } from "@/app/actions";

async function Checkout({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const order = await getOrderByCode(code);
  if (!order) notFound();
  if (order.status !== "pending") redirect(`/order/${order.code}`);

  const pay = completePracticePayment.bind(null, order.code);

  return (
    <div className="grid min-h-[70vh] lg:grid-cols-2">
      <section className="bg-stone-100 px-6 py-12 lg:px-16">
        <Link href="/" className="text-sm text-stone-500 hover:text-stone-900">← Back to store</Link>
        <p className="mt-8 text-sm text-stone-500">Pay Merch Store</p>
        <p className="mt-1 text-4xl font-semibold">{formatMoney(order.totalCents)}</p>
        <ul className="mt-8 space-y-4">
          {order.items.map((i) => (
            <li key={i.productId} className="flex justify-between text-sm">
              <span>
                <span className="font-medium">{i.name}</span>
                <span className="block text-stone-500">Qty {i.quantity} · {formatMoney(i.priceCents)} each</span>
              </span>
              <span className="font-medium">{formatMoney(i.priceCents * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex justify-between border-t border-stone-300 pt-4 font-medium">
          <span>Total due</span><span>{formatMoney(order.totalCents)}</span>
        </div>
      </section>

      <section className="bg-white px-6 py-12 lg:px-16">
        <div className="mx-auto max-w-sm">
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Practice mode.</strong> No card is needed and nothing is charged. Real Stripe payments come in Phase 2.
          </div>
          <h2 className="mt-8 font-medium">Contact</h2>
          <p className="mt-2 rounded-lg border border-stone-200 px-3 py-2 text-sm">{order.buyerEmail}</p>
          <h2 className="mt-6 font-medium">Pickup name</h2>
          <p className="mt-2 rounded-lg border border-stone-200 px-3 py-2 text-sm">{order.buyerName}</p>
          <h2 className="mt-6 font-medium">Payment</h2>
          <p className="mt-2 rounded-lg border border-dashed border-stone-300 px-3 py-6 text-center text-sm text-stone-400">
            Stripe&apos;s secure card form will appear here
          </p>
          <form action={pay}>
            <button className="mt-6 w-full rounded-lg bg-indigo-600 py-3 font-medium text-white hover:bg-indigo-500">
              Pay {formatMoney(order.totalCents)}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

export default function CheckoutPage(props: PageProps<"/checkout/[code]">) {
  return (
    <Suspense fallback={<p className="p-12 text-stone-400">Loading checkout…</p>}>
      <Checkout params={props.params} />
    </Suspense>
  );
}
