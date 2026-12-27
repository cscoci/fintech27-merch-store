# Fintech'27 Merch Store

A web app for ordering club merch online, paying by card through **Stripe Checkout**, and picking it up in person.

**Walkthrough:** https://cscoci.github.io/fintech27-merch-store/

## What it does
- **Shop:** members choose items and quantities and enter a name and email for pickup.
- **Pay:** they're sent to Stripe's hosted checkout, so card details never touch this app.
- **Confirm:** the server verifies payment with Stripe (on return and through a signed webhook) and checks the amount before marking an order paid, then shows a pickup code.
- **Admin:** a password-protected page to edit prices, items and photos, see paid orders, and mark pickups.

## Built with
Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS · SQLite + Drizzle ORM · Stripe

## Run it locally
1. `npm install`
2. Copy `.env.example` to `.env.local` and set `ADMIN_PASSWORD`. Add a Stripe **test** key as `STRIPE_SECRET_KEY` for real test payments; without one, the app uses a practice checkout.
3. `npm run dev`, then open http://localhost:3000 (admin at `/admin`).

The `docs/` folder holds the walkthrough page served by GitHub Pages.
