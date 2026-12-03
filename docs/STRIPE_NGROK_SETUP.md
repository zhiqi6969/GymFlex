# Stripe test-mode Checkout + ngrok webhook setup (Windows)

This is a **test-only** integration. Never use live card numbers or live Stripe keys. The ngrok tunnel exposes your local dev server to the internet, so keep `ENABLE_DEMO_PAYMENTS=false`. No `.env` secrets should be committed.

## Prerequisites
- Node.js 20 or later; MySQL Server; MySQL Workbench
- Stripe account that can access **test mode** and API keys
- ngrok account and Windows ngrok agent
- `npm run db:init` and `npm run db:check` succeed

## A. Start GymFlex and set Stripe test credentials

Open `GymFlex_Stripe_ngrok` in VS Code; run `npm install`, `Copy-Item .env.example .env`, then edit only the **private** `.env` file.

- `DB_HOST=127.0.0.1`, `DB_PORT=3306`
- `DB_USER=gymflex_stripe_app`
- `DB_PASSWORD="YOUR_PRIVATE_MYSQL_PASSWORD"`
- `DB_NAME=gymflex_stripe`
- `SESSION_SECRET=` generate via `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- `STRIPE_SECRET_KEY=sk_test_...` from Stripe's **test-mode** API keys screen.
- `STRIPE_WEBHOOK_SECRET=whsec_...` comes **later**, from the webhook endpoint (it is NOT the Stripe API secret).
- `APP_URL=http://localhost:3000` works for testing from your computer. If you want to browse the full site using the ngrok URL, set `APP_URL=https://YOUR_NGROK_DOMAIN` and restart GymFlex.
- `ENABLE_DEMO_PAYMENTS=false` while ngrok is running.

Run `npm run preflight`, `npm run db:init`, `npm run db:check`, and `npm run dev`. Open http://localhost:3000 and confirm homepage and plans appear.

## B. Set up ngrok (separate PowerShell terminal)

Install ngrok for Windows. The current official Windows installation option is:

```powershell
winget install ngrok -s msstore
```

Use the [ngrok Windows instructions](https://ngrok.com/download/windows) if winget is unavailable. In your terminal:

```powershell
ngrok config add-authtoken YOUR_PRIVATE_NGROK_AUTHTOKEN
ngrok http 3000
```

Keep the ngrok process running and copy its HTTPS forwarding address, which looks like `https://your-domain.ngrok-free.app`. This is a **development tunnel**, not permanent production hosting. Test that `https://your-domain.ngrok-free.app/health` returns `{ "ok": true }`.

**Do not confuse the ngrok authtoken with the Stripe webhook secret.** They are different credentials.

## C. Register the webhook in Stripe

In your Stripe account ensure you are using the **test environment**. Open Stripe's **Workbench / Webhooks** area (the exact menu label can change), add a webhook endpoint (or event destination) with:

```text
https://your-domain.ngrok-free.app/webhooks/stripe
```

Select these events:

```text
checkout.session.completed
checkout.session.async_payment_succeeded
checkout.session.async_payment_failed
checkout.session.expired
payment_intent.payment_failed
```

Reveal the signing secret for **that endpoint** (`whsec_...`) and paste it into your private `.env` as `STRIPE_WEBHOOK_SECRET=...`. Restart `npm run dev` to load the updated secret. If your ngrok URL changes, update the Stripe webhook destination and optionally `APP_URL`.

**Why express.raw matters:** `app.js` registers `POST /webhooks/stripe` with `express.raw({type:'application/json'})` before Express JSON/body parsing. The handler calls Stripe's `constructEvent(...)` to verify the signature. Unauthorized/incorrectly signed webhooks must receive HTTP 400.

## D. Actual payment test

1. Register a **customer** in GymFlex.
2. Go to Memberships → choose Day Pass (S$10.00) → checkout → Create order.
3. Select **Stripe test checkout**, which redirects to a Stripe-hosted page.
4. For success, use the official Stripe test card `4242 4242 4242 4242`, a future expiry and any CVC required by Stripe.
5. After returning to the result page, payment may briefly show **PENDING**. Refresh after the signed webhook arrives. For success, MySQL should show `payments.status='APPROVED'`, `orders.status='PAID'`, and a matching `memberships` record.
6. For card failure, create another order and use an officially documented declining test card (for example `4000 0000 0000 0002`). Stripe Checkout may keep the session open so the customer can retry. `payment_intent.payment_failed` records a failed **attempt** in `failed_payment_attempts` and `payment_events`; it does NOT prematurely activate or permanently close the membership.
7. To demonstrate **DECLINED** (a closed unpaid order), return to that order's payment selection screen and click **Expire Stripe TEST session**. The server asks Stripe to expire the session, verifies its response, then records a declined/closed order. This is an expiration, **not a card-decline result**.
8. Test **PENDING** by creating an order and opening Stripe checkout without completing payment.
9. Test three failed card attempts within ten minutes and verify `STRIPE_THREE_FAILURES_10M` appears in the admin dashboard. Test-mode fraud scenarios depend on Stripe actually emitting `payment_intent.payment_failed` events for those attempts.
10. Test an approved payment refund: the customer requests it; the admin calls Stripe **test** refund API, updates the payment, membership and audit history on success.

Check Stripe's test-mode **webhook delivery logs** for HTTP 2xx results. On errors: HTTP 400 can mean incorrect `whsec_` signing secret or mismatched metadata; HTTP 503 means missing config; HTTP 500 means a database processing failure. Remember that real HTTP webhook deliveries are what prove the integration, not the return URL.

## E. Which parts are real?

| Part | Reality |
|---|---|
| Stripe Checkout with `sk_test_` and hosted test card | Real API call in the **Stripe test environment** (no real money) |
| ngrok | Real HTTPS forwarding to your local computer |
| Signed Stripe webhook | Real Stripe event, signature checked before DB updates |
| QR-inspired demonstration | Simulated / not a real PayNow transfer; disabled by default |
| Dev-only manual demo outcomes | Simulated / not payment-provider results; disabled by default |

## F. C372 evidence to capture yourself

- Stripe test-mode Checkout screen (not revealing secrets)
- Stripe webhook destination and delivery log showing a successful POST
- MySQL `payments`, `orders`, `memberships` matching a verified Stripe payment
- One pending and one declined/expired order
- Recorded failed attempts and an alert if triggered
- Transaction history, admin dashboard and test-mode refund

ngrok **does not replace public deployment** for the final C372 assessment. Keep the project in GitHub and separately deploy to Render or another hosting provider with a persistent MySQL database; use a new webhook destination and `whsec_` secret for that deployment.

### References

- [Stripe fulfillment and asynchronous events](https://docs.stripe.com/payments/existing-customers?platform=web&ui=stripe-hosted)
- [Stripe test payments](https://docs.stripe.com/testing)
- [ngrok Windows installation](https://ngrok.com/download/windows)
- [ngrok local development quickstart](https://ngrok.com/docs/start)
