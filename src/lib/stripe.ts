import "server-only";
import Stripe from "stripe";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, type Order } from "@/db/schema";

let client: Stripe | null = null;

/** Stripe client, or null when no key is set (the store then runs in practice mode). */
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client ??= new Stripe(key);
  return client;
}

export const stripeEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY);

/** The site's own address, e.g. http://localhost:3456 or https://your-app.up.railway.app */
async function siteOrigin() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Creates a Stripe Checkout page for a pending order and returns its URL. */
export async function createCheckoutSession(order: Order) {
  const stripe = getStripe();
  if (!stripe) throw new Error("Stripe is not configured");
  const origin = await siteOrigin();
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    // Charge in US dollars only (no automatic local-currency conversion).
    adaptive_pricing: { enabled: false },
    customer_email: order.buyerEmail,
    line_items: order.items.map((i) => ({
      quantity: i.quantity,
      price_data: {
        currency: "usd",
        unit_amount: i.priceCents,
        product_data: { name: i.name },
      },
    })),
    metadata: { order_code: order.code },
    client_reference_id: order.code,
    success_url: `${origin}/order/${order.code}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout/${order.code}`,
  });
  await db.update(orders).set({ stripeSessionId: session.id }).where(eq(orders.id, order.id));
  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return session.url;
}

/**
 * Marks an order paid if Stripe says this Checkout Session is paid and matches the order.
 * Safe to call more than once (from the return page and from the webhook).
 */
export async function markPaidFromSession(session: Stripe.Checkout.Session) {
  const code = session.metadata?.order_code;
  if (!code || session.payment_status !== "paid") return false;
  const [order] = await db.select().from(orders).where(eq(orders.code, code)).limit(1);
  if (!order) return false;
  if (order.status !== "pending") return true;
  // If Stripe ever converted currency, compare the original (USD) amount.
  const paidUsdCents = session.currency_conversion?.amount_total ?? session.amount_total;
  if (paidUsdCents !== order.totalCents) {
    console.error(`Stripe amount ${paidUsdCents} does not match order ${code} total ${order.totalCents}`);
    return false;
  }
  await db
    .update(orders)
    .set({ status: "paid", paidAt: new Date(), stripeSessionId: session.id })
    .where(and(eq(orders.id, order.id), eq(orders.status, "pending")));
  return true;
}

/** Looks up a Checkout Session with Stripe (server-side, so it can't be faked) and records payment. */
export async function confirmSession(sessionId: string) {
  const stripe = getStripe();
  if (!stripe || !sessionId.startsWith("cs_")) return false;
  try {
    return await markPaidFromSession(await stripe.checkout.sessions.retrieve(sessionId));
  } catch (err) {
    console.error("Could not confirm Stripe session", err);
    return false;
  }
}
