# C372 GymFlex – Test Plan and Evidence Log

## Evidence instructions

Run the app against your MySQL database. Enter **Actual Result, Pass/Fail and Screenshot** in the final three columns only after personally conducting each test. Do not claim the application is tested based only on code generation. Use private test accounts and Stripe **test-mode** values.

| Test ID | Action | Expected result | Actual result / Pass-Fail / screenshot |
|---|---|---|---|
| T01 | Open `/` | Styled home page and navbar visible | **To be verified locally** |
| T02 | Open `/memberships` | 3 database-backed starter plans at S$10/S$50/S$135 | **To be verified locally** |
| T03 | Register a new valid customer | Login session established, hashed password stored | **To be verified locally** |
| T04 | Sign in with wrong password | Generic warning, user remains logged out | **To be verified locally** |
| T05 | Select Monthly Pass | Checkout summary shows S$50 and 30 days | **To be verified locally** |
| T06 | Submit checkout for Monthly Pass | PENDING order, PENDING payment, CREATED event | **To be verified locally** |
| T07 | Tamper with browser body by adding `amount_cents=1` | Recorded amount is still 5000 cents | **To be verified locally** |
| T08 | Initiate Stripe TEST checkout | Hosted Stripe test payment screen opens | **To be verified with test account** |
| T09 | Complete successful Stripe test payment and signed webhook | APPROVED payment, PAID order, ACTIVE membership and audit event | **To be verified with test account** |
| T10 | Initiate payment but do not complete | PENDING; no ACTIVE membership | **To be verified locally** |
| T11 | Generate a real declining Stripe test outcome | DECLINED; no membership created | **To be verified with test account** |
| T12 | Re-send identical webhook event | No duplicate activation or duplicate outcome event | **To be verified with test account** |
| T13 | While logged in as customer A, manually open B's transaction ID | 404/not found; customer B record not displayed | **To be verified locally** |
| T14 | Make three locally simulated declined payment attempts within 10 minutes | One alert visible in admin monitoring panel | **To be verified locally** |
| T15 | Mark monitoring alert reviewed | reviewed_at timestamp saved and reflected on screen | **To be verified locally** |
| T16 | View QR-inspired demo | Clearly labelled SIMULATED / NOT PAYNOW and a scannable demo payload only | **To be verified locally** |
| T17 | Request approved payment refund | REQUESTED record stored, no duplicate request permitted | **To be verified locally** |
| T18 | Admin processes successful Stripe test refund | REFUNDED payment/order, revoked membership, audit event | **To be verified with test account** |
| T19 | Edit admin plan amount | Later checkout uses new fee, older orders unchanged | **To be verified locally** |
| T20 | Login as customer and visit `/admin` | 403 access denied | **To be verified locally** |
| T21 | Submit form without CSRF token | 403 request rejected | **To be verified locally** |
| T22 | Inspect source and network requests | No real card input or card-data storage | **To be verified locally** |
| T23 | Open deployed link from private/incognito browser | Public site reachable; test webhook and DB configured | **To be verified after deployment** |

## Repeatable local demo procedure

1. Use a clean database. Run `npm run db:init` once. Confirm that `membership_plans` contains Day Pass, Monthly Pass, 3-Month Pass.
2. Run `npm test` and `npm run check`; capture terminal results.
3. Start server with `npm run dev`. Register customer A. Capture login and plan pages.
4. Buy Monthly Pass and leave it PENDING. Capture MySQL `orders` / `payments` records (hide user email if necessary).
5. In local development, choose **SIMULATED DECLINED** for three separate new orders. Log into an administrator account and capture `THREE_DECLINES_10M` alert and its review action.
6. Create a new order, choose **SIMULATED APPROVED**; capture membership activation and transaction history. Clearly label this evidence **simulation**.
7. Request a refund and have the admin process the simulated refund. Capture refund status and revoked membership.
8. Configure Stripe test keys plus signed webhook and repeat success/decline/refund with **actual test-provider** evidence. Distinguish this clearly from simulation.
9. Test permission boundaries using two accounts.
10. Make Git commits and record commit hashes. Deploy and test from an incognito window.

## Example read-only MySQL evidence queries

```sql
USE gymflex;
SELECT id,name,price_cents,duration_days FROM membership_plans ORDER BY id;
SELECT id,user_id,plan_name,amount_cents,status FROM orders ORDER BY id DESC LIMIT 10;
SELECT id,order_id,provider,provider_reference,status,created_at FROM payments ORDER BY id DESC LIMIT 10;
SELECT id,user_id,order_id,status,starts_at,ends_at FROM memberships ORDER BY id DESC LIMIT 10;
SELECT payment_id,event_type,event_key,created_at FROM payment_events ORDER BY id DESC LIMIT 20;
SELECT user_id,rule_code,message,created_at,reviewed_at FROM monitoring_alerts ORDER BY id DESC LIMIT 10;
SELECT payment_id,status,amount_cents,provider_reference FROM refunds ORDER BY id DESC LIMIT 10;
```

Never include secret credentials, real card information, or personally identifying customer records in submission screenshots.
