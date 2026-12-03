# C372 Final Assessment – Requirement Coverage Matrix

This matrix maps the uploaded six-page C372 FA brief to concrete GymFlex implementation. **Coverage of source code is not proof of successful end-to-end operation**. Local MySQL and Stripe test-mode evidence must be supplied after actual execution.

| C372 brief item | File / screen / planned evidence | Verification status |
|---|---|---|
| (a) MVC / baseline / wireframes / database | `app.js`, routes/controllers/models/views, `03_WIREFRAMES.md`, schema.sql | Source present; runtime verification required |
| (b) User accounts / role access | `authController.js`, `auth.js`, `userModel.js`, login/register, protected routes | Source present; local testing required |
| (c) Select payable item; trusted price | MySQL membership plans; `orderModel.createOrder` re-reads price | Source present; tamper test required |
| (d) Checkout and traceable business + payment records | Checkout EJS + transaction insert of order/payment/event | Source present; database test required |
| (e) Test payment provider | Stripe test Checkout and signed test webhook | Integration code present; test keys/verified provider events REQUIRED |
| (f) Approved, Pending, Declined | `paymentStatus.applyStatus` and customer result page | Code paths present; provider and demo evidence required |
| (g) Persistent record and transaction history | `payments`, `orders`, `payment_events`; transactions/details EJS | Source present; DB evidence required |
| (h) Security control | bcrypt hashing, CSRF, sessions, owner/admin access, webhook signature | Source present; negative testing required |
| (i) Monitoring rule | 3 declines within 10 minutes; `monitoring_alerts` admin review | Source present; reproduce trigger |
| (j) QR / PayNow-inspired alternative | Local-only simulated QR + card/QR comparison in architecture | Source present; clearly NOT real PayNow; approval may be required if used as provider substitute |
| (k) Refund or reversal | Customer request, admin processing, Stripe TEST refund, atomic membership revoke | Source present; verified refund required |
| (l) Payment report | Admin summary + recent transactions, refund/alerts table | Source present; screenshot + query matching needed |
| GitHub commits | `.gitignore`, README and deployment instructions | **Student must create repo and demonstrate commits** |
| Public deployment | `08_DEPLOYMENT.md` | **Student must deploy and verify URL** |
| Demo ≤7 min | `06_DEMO_SCRIPT.md` | **Student must record video** |
| Project report/wireframes/SQL | `05_GA_REPORT_DRAFT.md`, wireframes, schema/seed | Templates/source supplied; add personal evidence |
| Individual AI journal | `07_AI_JOURNAL_TEMPLATE.md` | **Student must record actual interactions and modifications** |
| Individual declaration | Report/journal placeholder | **Student must complete and sign authentically** |

**Do not claim "all complete" until the final two columns are supported by real evidence.**

### December 2026 Stripe + ngrok rebuild additions

- MySQL setup: `database/WORKBENCH_FIRST.sql`; separate `gymflex_stripe` database.
- Signed test-mode webhook forwarded over ngrok: `POST /webhooks/stripe` configured in Stripe test mode, signature verified using endpoint-specific `whsec_` key.
- Failed test card attempts: `failed_payment_attempts` table, `STRIPE_THREE_FAILURES_10M` monitoring rule.
- Provider-confirmed session expiration: `POST /payments/:id/stripe-expire` to demonstrate a closed unpaid order.
- Windows step-by-step installation and webhook setup: `docs/STRIPE_NGROK_SETUP.md`.

**Not yet verified:** Stripe test payments, webhook HTTP deliveries, database migrations/queries and admin refund behavior must be run on the student's Windows PC.
