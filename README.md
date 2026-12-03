# GymFlex — C372 Stripe + ngrok rebuild

**A fresh, original GymFlex payment-enabled membership website**, adapted from the MVC patterns of PetCareAppMVC and aligned to the Republic Polytechnic C372 Payment Technologies graded-assignment brief. Uses **Node.js 20+, Express, EJS, MySQL, Stripe Checkout (TEST mode), and ngrok for HTTPS local webhook delivery**.

> **Status:** Source project assembled and JavaScript syntax + four independent unit tests checked. It is **not a verified public deployment**. The local MySQL server, Stripe test account, ngrok account and real signed webhook deliveries are not available to this authoring environment; you must complete the end-to-end tests on your own computer. The `ENABLE_DEMO_PAYMENTS` feature is disabled by default for safe ngrok exposure.

## Start here: new Windows installation

### 1. Open MySQL Workbench — create a separate database

Use your **working administrator connection** in MySQL Workbench. Open `database/WORKBENCH_FIRST.sql` and execute its statements after replacing both `CHOOSE_A_PRIVATE_PASSWORD` placeholders with a **new private password**. This creates:

- **Database:** `gymflex_stripe` (different from the old `gymflex` project)
- **Application user:** `gymflex_stripe_app` at `localhost`
- **Permission:** access to `gymflex_stripe` only

Then in MySQL Workbench, optionally create a *new connection* using host `127.0.0.1`, port `3306`, username `gymflex_stripe_app` and this new password; click **Test Connection**.

**Do not manually insert membership plans** or copy old GymFlex tables. They are created using the project's schema and seed script. Never upload a password-filled SQL file to GitHub.

### 2. Open this exact project folder in VS Code

Extract the ZIP and open the folder containing **`package.json` and `app.js`**. In PowerShell:

```powershell
npm install
Copy-Item .env.example .env
```

Open the new **private** `.env` in VS Code, then enter the same MySQL password used in Workbench. Use:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=gymflex_stripe_app
DB_PASSWORD="YOUR_PRIVATE_MYSQL_PASSWORD"
DB_NAME=gymflex_stripe
```

Keep the other `.env` settings already present. Generate a random `SESSION_SECRET` with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output into `SESSION_SECRET=` in `.env`. Do **not** share the `.env` file or use a previously exposed password. It is excluded by `.gitignore`.

### 3. Initialize and run

```powershell
npm run preflight
npm run db:init
npm run db:check
npm run dev
```

Open **http://localhost:3000**. Try the membership plans (Day S$10 / Monthly S$50 / 3-month S$135), customer registration and checkout creation. Database seed uses unique names and `INSERT IGNORE`, so rerunning doesn't duplicate the three plans. The new schema is non-destructive (no DROP/TRUNCATE).

### 4. Connect Stripe test-mode Checkout

Open your Stripe Dashboard in **test mode**, find the **test secret key** and put it into your private `.env` as `STRIPE_SECRET_KEY=sk_test_...`. The test-only app refuses `sk_live_` keys. Keep `ENABLE_DEMO_PAYMENTS=false` during ngrok use.

Install and run ngrok in a **second** PowerShell window:

```powershell
winget install ngrok -s msstore
ngrok config add-authtoken YOUR_PRIVATE_NGROK_AUTHTOKEN
ngrok http 3000
```

Copy your displayed ngrok HTTPS URL and create a **Stripe test webhook** pointing to:

```text
https://YOUR_NGROK_DOMAIN/webhooks/stripe
```

Subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, and `payment_intent.payment_failed`. Copy that endpoint's **signing secret** (`whsec_...`) into private `.env` as `STRIPE_WEBHOOK_SECRET=...`. **Restart** `npm run dev`.

The ngrok URL is the **webhook destination**, whereas `APP_URL` can remain `http://localhost:3000` for local checkout return pages. If you browse GymFlex through ngrok, set `APP_URL` to its HTTPS URL and restart the app so Stripe sends you back to the tunnel hostname.

For all details, including where to look for webhook delivery success and how to test approved, pending and declined outcomes, open **`docs/STRIPE_NGROK_SETUP.md`**.

### 5. Test end-to-end

- Register a customer, choose a membership, checkout and click **Stripe TEST Checkout**.
- Complete a test payment using Stripe's official test card `4242 4242 4242 4242` with a future expiry and any CVC; this does **not** charge money.
- Refresh the order status **after webhook delivery**. An `APPROVED` payment should produce a `PAID` order and `ACTIVE` membership.
- Leave an unpaid checkout open to demonstrate `PENDING`.
- For a failed test-card attempt, Stripe can keep Checkout open; GymFlex logs a `payment_intent.payment_failed` event as an attempt, but the order stays pending for retry. To demonstrate a **closed declined** order, use the **Expire Stripe TEST session** button from its payment page; the server calls the provider's session-expiry API before updating the order.
- Test transaction history, customer-specific authorization, refund requests, admin test refunds, alerts and reports. Keep evidence screenshots, with secrets concealed.

**Important:** Returning from Stripe to GymFlex does NOT activate the membership. `POST /webhooks/stripe` uses Express raw body, verifies Stripe's signature, verifies test mode, currency, amount and matching order/payment reference, and applies status updates idempotently. An unsigned webhook is rejected.

## Feature map (assignment)

| Requirement | Implementation |
|---|---|
| MVC web app, EJS, MySQL | `app.js`, `routes/`, `controllers/`, `models/`, `views/`, `database/` |
| Authentication and role access | Registration/login/logout, session store, middleware |
| Membership selection and trusted price | MySQL plans, checkout price snapshot made server-side |
| Checkout and traceable records | Atomic `orders` + `payments` transaction; payment audit events |
| Stripe test provider | Hosted Checkout plus signed ngrok-forwarded webhook |
| Approved / Pending / Declined | Webhook status processing; pending until verified; provider session expiry |
| History | Customer-owned transaction list and details |
| Security controls | Password hashing, sessions, CSRF, parameterized SQL, rate limiting, signed webhooks |
| Fraud monitoring | Log Stripe failed card attempts; alert after 3 in 10 minutes; separate dev-only rule |
| QR/PayNow-inspired alternative | Clearly **simulated**, not a real transfer; optional dev-only demonstration |
| Refund/cancellation | Customer refund request + admin Stripe **test** refund; revoke associated membership |
| Reporting | Admin payment dashboard, statuses and reviewable monitoring alerts |

**Customer memberships are individual, one-time purchases**, not recurring billing subscriptions. Prices and durations are reference data in MySQL, not accepted from the browser.

## How the architecture connects

`EJS view → Express route → auth/CSRF middleware → controller → MySQL model → checkout session → Stripe hosted TEST checkout → ngrok → signed /webhooks/stripe → payment status transaction → membership + audit history`

The authenticated JSON lesson endpoints in `routes/apiRoutes.js` cover PetCare-style GET payment-preparation and POST mock payment testing. These local mock endpoints are **not** provider integration, and are disabled by default in this ngrok rebuild.

## Project scripts

| Script | Action |
|---|---|
| `npm run preflight` | Checks basic `.env` settings without printing secrets |
| `npm run db:init` | Creates the `gymflex_stripe` schema and seeds 3 plans |
| `npm run db:check` | Checks database login and tables |
| `npm run dev` | Starts development server with nodemon |
| `npm start` | Starts server with node |
| `npm run admin:create` | Creates admin from temporary `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` values in `.env` |
| `npm test` | Runs included unit tests |
| `npm run check` | Checks JavaScript syntax |

To create an admin, **temporarily** set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (12+ chars) and optional `ADMIN_NAME` in `.env`, run `npm run admin:create`, then **remove `ADMIN_PASSWORD`** from `.env` and restart. Admin screens are behind session role checks.

## Folder overview

- `database/` — Workbench setup example, `schema.sql`, `seed.sql`
- `config/` — MySQL connection pool
- `models/` — database access, purchase and payment records
- `controllers/` — page and payment logic
- `services/` — Stripe client, status transitions, failed-attempt monitoring
- `routes/` — public, customer, admin, API and payments
- `middleware/` — sessions, access control and CSRF
- `views/`, `public/css/` — original responsive EJS website
- `scripts/` — DB setup, preflight, admin creation, checks
- `tests/` — Node tests
- `docs/` — specification, ERD/architecture, wireframes, test plan, report draft, demo script, AI journal and requirements mapping

## Common errors

**`ER_ACCESS_DENIED_ERROR` / `Access denied`** — `DB_USER` still `root`, the `.env` password differs from the new MySQL user, or the new user lacks access. Use the fresh `gymflex_stripe_app` credentials. Do not change `config/db.js` when the problem is the account password.

**`Unknown database`** — Complete `database/WORKBENCH_FIRST.sql`, then `npm run db:init`.

**`No Stripe button`** — `STRIPE_SECRET_KEY=sk_test_...` still not set, or server not restarted.

**`Invalid webhook signature`** — Wrong `whsec_` value for that specific Stripe endpoint, or webhook URL is targeting the wrong local app. Don't use ngrok's authtoken as a Stripe secret.

**`APPROVED` not displayed yet** — Check Stripe **test** webhook delivery logs and ngrok session; return URL alone cannot approve a payment.

**`ngrok ERR_NGROK_...`** — Check your ngrok account authtoken and `ngrok http 3000` setup; confirm GymFlex is listening on 3000.

**`npm install` error** — Check that VS Code's terminal is in the folder containing `package.json`, not its parent ZIP-extraction folder.

## Completing the C372 submission

This is a project source foundation, **not a complete verified assessment submission**. You still need to demonstrate the actual Stripe test flow, save real screenshots and results, create/push your GitHub repository, deploy a public site with persistent MySQL and a new Stripe webhook endpoint, record the ~7-minute demo, and complete your individual reflection, AI journal and declaration. Your uploaded brief lists Week 6 and Week 8 milestones and the final deadline **29 January 2027, 11:59 PM**.

Do not present mock transactions as actual provider integration. Don't submit source you cannot explain in the interview. The `docs/` folder contains editable drafts to review and personalize.
