# Merch Store — Build Plan

**Goal:** A website where people pick merch, check out and pay online, then collect it from you in person.

**Big idea:** Shoppers never type their card into *your* site. They're sent to **Stripe Checkout**, a secure payment page that Stripe hosts. Stripe handles the card and tells your site when payment works. That keeps you out of the business of handling card data, which is risky and heavily regulated.

---

## What the app does

| Who | What they can do |
|---|---|
| **Shopper** | See the items (e.g. t-shirt, mug, sticker), choose quantities, enter name + email for pickup, pay, and get an order number |
| **You (admin)** | Log in with a password, set item names and prices, see every paid order (who, what, how many) and mark it **picked up** |

No shipping, no addresses. Pickup is in person.

---

## The stack (the parts and what they do)

- **Next.js**: the web app (pages + server code in one project)
- **React + Tailwind**: how pages are built and styled
- **SQLite + Drizzle**: a small database file that stores products and orders
- **GitHub**: stores your code online
- **Railway**: puts the site on the internet
- **Stripe**: takes the payments (test mode first, so no real money)

---

## Phase 1: Build it on your computer (Claude does this)

1. **Set up the project.** New folder `merch-store`, Next.js + Tailwind, git repo.
2. **Database.** Two tables:
   - `products`: name, price, active or not
   - `orders`: buyer name, email, items + quantities, total, status (`pending` → `paid` → `picked_up`)
3. **Shop page.** Product cards with + / − quantity buttons and a running total.
4. **Practice checkout.** A page that *looks like* Stripe Checkout but takes **no real card details**: you click "Pay" and the order is marked paid. This lets you test the whole flow before Stripe is set up.
5. **Confirmation page.** "Thanks! Order #12. Show this at pickup."
6. **Admin page.** Password-protected. Edit prices; see the order list; tick off pickups.
7. **Run it locally** at `http://localhost:3000` and click through a full order.

✅ **Done when:** you can place a practice order and see it appear in admin.

---

## Phase 2: Real Stripe payments in test mode (you + Claude)

**You do these (they involve your secret keys, so don't paste them into chat):**
1. Sign up at stripe.com. Any business name is fine; choose "Accept online payments", "Digital goods" (or physical), "Let us handle disputes".
2. Stay in **Test / Sandbox mode**.
3. Dashboard → search **"API keys"** → copy the **Secret key** (`sk_test_...`).
4. Put it in a file named `.env.local` in the project: `STRIPE_SECRET_KEY=sk_test_...`

**Claude does these:**
5. Replace the practice checkout with real Stripe Checkout. Your site creates a Stripe session and sends the shopper there.
6. Add a **webhook** endpoint (`/api/stripe/webhook`). Stripe calls it after payment, and the order is marked `paid` *only* then. This is what makes it trustworthy.

**You:**
7. Test with card **4242 4242 4242 4242**, any future date, any CVC.

✅ **Done when:** a test payment shows up in your Stripe dashboard *and* as paid in your admin page.

---

## Phase 3: Put it online (you + Claude)

1. Claude pushes the code to a **private GitHub repo**.
2. Claude creates a **Railway** project; you connect the repo in Railway (Settings → Connect Source → pick the repo).
3. Note: SQLite needs a Railway **volume** so orders survive redeploys (or switch to Railway Postgres; Claude can do either).
4. **You** add secrets in Railway → Variables: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ADMIN_PASSWORD`.
5. **You** create the webhook in Stripe: search **"Workbench"** → Webhooks → add endpoint `https://<your-railway-url>/api/stripe/webhook`, select the **checkout** events → copy the signing secret (`whsec_...`) into Railway.
6. Place a test order on the live site.

✅ **Done when:** the live URL takes a test payment end to end.

---

## Later (only when you're ready for real money)
- Finish Stripe account activation (bank account, identity), switch to **live** keys.
- Optional: email receipts (Stripe can send these automatically), stock limits, sizes.

---

## Who handles what, in one line
**Claude writes the code and runs commands. You create accounts and handle every secret key.**
