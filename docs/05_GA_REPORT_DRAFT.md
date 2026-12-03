# C372 Final Assessment – GymFlex Project Report (DRAFT)

**Student:** [Your name]  
**Class:** [Your class]  
**Student ID:** [Your ID]  
**Project:** GymFlex – Gym Membership Payment System  
**Repository:** [Insert your real GitHub repository URL]  
**Deployment:** [Insert actual public deployment URL after verification]

> **This is a working report draft, not a certified completed assessment.** Insert evidence captured from your own running website, actual Stripe TEST results, personal development reflections, your own AI Interaction Journal and your own Individual Declaration of Compliance before submitting.

## 1. Project objective and business need

GymFlex is an original online gym membership purchasing application for gym customers and administrators. It addresses the inconvenience of manual membership sign-ups and the difficulty of tracking membership and payment history. Customers register, compare three gym plans, check out with a server-verified price, pay in a provider **test** environment and review membership and payment status. Administrators can manage membership plans, monitor transactions, investigate abnormal payment patterns and process eligible refunds.

Payment is central to the application. A plan selection becomes an order, a pending payment and an auditable record; only a confirmed approved payment activates the gym membership.

## 2. Method and development approach

The application adapts PetCareAppMVC classroom patterns: routes handle HTTP requests, middleware checks sessions/authorization/CSRF, controllers validate inputs, models communicate with MySQL, and EJS views render data. A short specification and acceptance-criteria table were prepared before implementing the UI and payment workflow. The system uses CommonJS modules, Node.js, Express, MySQL, EJS, bcrypt, sessions and Stripe test Checkout.

**Development milestones:**
- Week 2: Business need, three payable membership plans, baseline features and initial MVC structure.
- Week 3: Functional/non-functional requirements, business rules, acceptance criteria and payment architecture.
- Week 4: ERD, data model, route map, checkout and interface sketches.
- Week 5: Database-backed order creation with persistent PENDING payment.
- Week 6: Stripe test-mode Checkout and signed webhook handling.
- Weeks 7–8: Session security, CSRF, server-side amount checks and three-declines monitoring alert.
- Week 9: QR-inspired simulated alternative and provider comparison.
- Week 10: Refund requests, admin processing, transaction history, reporting.
- Weeks 11–12: End-to-end testing, public deployment, video demo and interview preparation.

Replace milestones with **actual dates and evidence** of work completed.

## 3. Application design

The app uses roles `customer` and `admin`. Customers can see only their own records. Plans are Day Pass (S$10, 1 day), Monthly Pass (S$50, 30 days), and 3-Month Pass (S$135, 90 days), seeded in MySQL. Amounts are stored as **integer cents**, and orders preserve a snapshot of the selected plan's price, name and duration.

**Architecture:** `EJS form → Express route → middleware → controller → model → MySQL`. A payment service performs test-provider actions and coordinates atomic changes to payment, order, membership and audit-event tables.

**Database:** users, membership_plans, orders, payments, memberships, payment_events, monitoring_alerts, refunds, plus a MySQL-backed web_sessions table. Foreign keys, unique constraints and indexes support accuracy. The schema and Mermaid ERD are included in the project.

**Insert your wireframes here:**
- [Screenshot of planned home and pricing UI]
- [Screenshot of checkout summary]
- [Screenshot of payment result and transaction history]
- [Screenshot of admin monitoring dashboard]

## 4. Main payment workflow

1. The authenticated member chooses one active plan.
2. Checkout retrieves its current price/duration from MySQL, ignoring any user-provided amount.
3. A database transaction creates an order, a pending payment and a CREATED audit event.
4. For Stripe test checkout, the server sends the trusted amount to the hosted Stripe Checkout session.
5. A valid signed **test** webhook is verified against the payment/session reference, order, amount and currency.
6. APPROVED updates payment to APPROVED, order to PAID and creates an active membership. PENDING remains inactive; DECLINED updates the order without creating membership.
7. The customer sees the most recent database result and full transaction history.

**Insert evidence:** test-mode Checkout screen; signed webhook processing; side-by-side database status before/after; no card fields inside GymFlex.

## 5. Security controls

The project implements bcrypt password hashing; session-based protected routes and admin roles; CSRF protection; parameterized MySQL queries; server-side price validation; `.env` secret management; test-only Stripe key enforcement; and webhook signature checking with idempotent event processing. Actual secret values should never appear in reports or GitHub. The hosted provider page handles card input instead of GymFlex, reducing exposure to sensitive card data. PCI DSS is relevant because online card payments require an appropriate handling boundary; GymFlex delegates card entry to a provider and should follow the provider's current integration/security guidance before any non-demo use.

**Evidence:** [Customer authorization 404], [CSRF 403], [Password hash in database (mask account)], [Valid test webhook / rejection of invalid signature].

## 6. Fraud detection / transaction monitoring

The model applies `THREE_DECLINES_10M`: when a customer's third DECLINED payment occurs within ten minutes, a monitoring alert is stored. The admin dashboard shows its rule, associated account, timestamp and review state. The rule is deliberately simple and can generate false positives; in a real business, thresholds, exclusions and escalation procedures would need validation.

**Evidence:** [three declined test orders], [monitoring_alerts MySQL row], [admin review screenshot].

## 7. Payment alternative: QR / PayNow-inspired

GymFlex includes a **local simulated QR demo**, intentionally encoded with a non-payment demonstration marker. It cannot transfer money and is not a PayNow integration. A production PayNow workflow would require a bank/payment-provider channel or settlement confirmation to verify funds before approving a membership. A card provider flow instead uses an authenticated hosted checkout and signed result callback. The simulated QR is a learning comparison, not proof of real payment-provider integration.

**Evidence:** [Simulated QR screen], [Description of provider/settlement verification needed].

## 8. Refund or reversal workflow

An authenticated customer can request a refund against an APPROVED payment. The server prevents duplicate refund requests. An admin processes it: a Stripe test payment uses the test refund API, while a local demonstration uses a clearly simulated refund. On completion, the refund, payment, order and membership statuses are updated in one transaction; the membership is revoked, and a REFUNDED audit event remains visible.

**Evidence:** [Refund request], [Admin processing], [provider test refund ID], [database/refund/membership update].

## 9. Payment reporting

The administrator dashboard summarises total, approved, pending, declined and refunded payments plus net approved value. It also lists recent payment records, monitoring alerts and refund requests. Figures come from persistent MySQL transactions, not hardcoded values. The history view lists each customer's own payment statuses, methods, dates and provider references.

**Evidence:** [Admin dashboard], [Customer history], [Matching MySQL query results].

## 10. Testing and limitations

Tests are documented in `04_TEST_PLAN.md`, including functional, security, payment, refund and monitoring scenarios. The project includes runnable Node.js unit tests for validation and formatting plus a JavaScript syntax check.

**Actual tested environment:** [Enter Node version, MySQL version, browser, deployed host, date].

**Verified results:** [Insert actual pass/fail results, screenshots and discussion of fixes].

**Known limits:** Stripe sandbox requires your own test account and signed webhook setup; a separate publicly accessible deployment requires a host and remote MySQL environment; the QR demo is not bank-connected; the application is a student assessment prototype and requires further operational/security review before any real-money use.

## 11. Analysis and critical reflection – YOU MUST COMPLETE

- What was the hardest part of adapting PetCareApp MVC to GymFlex? [Write in your own words]
- How did you resolve a database or payment bug? [Give a real example]
- Why did you choose server-side trusted pricing? [Explain with your evidence]
- What would you improve with more time? [Your ideas]
- What test results changed your implementation? [Your experience]

## 12. AI assistance acknowledgement – YOU MUST COMPLETE

Identify each tool used (e.g. ChatGPT, Codex), the actual prompts you entered, which files or content were AI-assisted, how you reviewed/edited/tested the results, and what you changed yourself. Include your Individual AI Interaction Journal. Do **not** claim you wrote AI-generated code unassisted.

## 13. Individual Declaration of Compliance – COMPLETE PERSONALLY

[Insert the declaration required by your lecturer/SA3 template, confirm its accuracy, date and sign personally. No signature is provided by this generated draft.]

## 14. Bibliography / technical references – ADD VERIFIED SOURCES

[C372 Final Assessment Graded Assignment, AY2026 Sem 2; Week 3 PetCareApp lesson materials; actual provider documentation consulted and dates; relevant PCI DSS material or MAS guidance as applicable.]
