# GymFlex Design, MVC Responsibilities and ERD

## MVC responsibility map (adapted from PetCareAppMVC)

| Component | Files | Responsibility |
|---|---|---|
| Application / middleware | `app.js`, `middleware/auth.js`, `middleware/security.js` | Create Express app; session storage; CSRF; login and admin access checks. |
| Views | `views/*.ejs`, `views/partials/*.ejs` | Display plans, input forms, checkout, status, history and admin reporting. |
| Routes | `routes/*.js` | Connect HTTP method and URL to controller; apply access checks. |
| Controllers | `controllers/*.js` | Validate request parameters, call models/services, send EJS/redirects. |
| Models | `models/*.js` | Parameterized MySQL queries and transactions, no HTML rendering. |
| Services | `services/stripeClient.js`, `services/paymentStatus.js` | External test provider and atomic payment-status/refund updates. |
| Database | `database/schema.sql`, `database/seed.sql` | Persistent linked records, FK rules, unique keys, seeded catalogue. |

## HTTP routes

| HTTP | URL | Authentication | Purpose |
|---|---|---|---|
| GET | `/`, `/memberships` | Public | Home and dynamic active plans |
| GET/POST | `/register`, `/login` | Public | Account authentication |
| POST | `/logout` | Session | Logout |
| GET | `/dashboard` | Customer/Admin | Membership status |
| GET/POST | `/checkout/:id` | Session | Review plan and create purchase/pending payment |
| GET | `/orders/:id/pay` | Owner | Choose test payment method |
| POST | `/payments/:id/stripe` | Owner | Start hosted Stripe test Checkout |
| POST | `/payments/:id/demo` | Owner, development only | Simulated outcome for testing |
| POST | `/payments/:id/qr` | Owner, development only | Start QR-inspired demo |
| GET | `/orders/:id/qr`, `/orders/:id/result` | Owner | View simulated QR / payment result |
| GET | `/transactions`, `/transactions/:id` | Owner | Payment history and detail |
| POST | `/refunds/:id/request` | Owner | Request refund on approved payment |
| POST | `/payments/:id/stripe-expire` | Order owner | Provider-verified expiration of an open Stripe test Checkout session |
| POST | `/webhooks/stripe` | Valid Stripe test signature | Trusted server-to-server outcome |
| GET | `/admin` | Admin | Report, catalogue, refunds, monitoring |
| POST | `/admin/plans`, `/admin/plans/:id` | Admin | Add/update plans |
| POST | `/admin/orders/:id/review-qr` | Admin, development only | Demonstrate simulated QR outcome |
| POST | `/admin/alerts/:id/review` | Admin | Review monitoring signal |
| POST | `/admin/refunds/:id/process` | Admin | Execute test refund / simulated refund |

## Entity relationship diagram (Mermaid source)

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    USERS ||--o{ MEMBERSHIPS : owns
    USERS ||--o{ MONITORING_ALERTS : generates
    MEMBERSHIP_PLANS ||--o{ ORDERS : selected_in
    MEMBERSHIP_PLANS ||--o{ MEMBERSHIPS : grants
    ORDERS ||--|| PAYMENTS : payment_record
    ORDERS ||--o| MEMBERSHIPS : activates
    PAYMENTS ||--o{ PAYMENT_EVENTS : logs
    PAYMENTS ||--o| REFUNDS : may_refund
    USERS ||--o{ REFUNDS : requests
    USERS {
      int id PK
      varchar email UK
      varchar password_hash
      enum role
    }
    MEMBERSHIP_PLANS {
      int id PK
      varchar name UK
      int price_cents
      int duration_days
      boolean is_active
    }
    ORDERS {
      int id PK
      int user_id FK
      int plan_id FK
      int amount_cents
      enum status
    }
    PAYMENTS {
      int id PK
      int order_id FK,UK
      varchar provider_reference UK
      enum status
      timestamp created_at
    }
    MEMBERSHIPS {
      int id PK
      int order_id FK,UK
      datetime starts_at
      datetime ends_at
      enum status
    }
    PAYMENT_EVENTS {
      int id PK
      int payment_id FK
      varchar event_key UK
    }
    MONITORING_ALERTS {
      int id PK
      int user_id FK
      varchar rule_code
      datetime reviewed_at
    }
    REFUNDS {
      int id PK
      int payment_id FK,UK
      enum status
      int amount_cents
    }
```

## Checkout and payment architecture

```mermaid
sequenceDiagram
  actor C as Customer
  participant E as GymFlex EJS/Express
  participant D as MySQL
  participant S as Stripe TEST Checkout
  C->>E: GET /checkout/:planId
  E->>D: Retrieve active plan price
  D-->>E: Price/duration
  E-->>C: Order summary
  C->>E: POST /checkout/:planId + CSRF
  E->>D: BEGIN: insert pending order and payment and audit event
  D-->>E: COMMIT, order ID
  C->>E: POST start Stripe test checkout
  E->>S: Hosted Checkout session, trusted price
  S-->>C: Test-mode hosted payment screen
  S->>E: Signed test webhook with verified session details
  E->>D: BEGIN: verify status and update order/payment/membership/event
  D-->>E: COMMIT
  C->>E: View /orders/:id/result
  E-->>C: Current DB status (APPROVED/PENDING/DECLINED)
```

**Important payment flow note:** The redirect to a success URL is not sufficient evidence of settlement. The server verifies the signed webhook and matches the Stripe session, order ID, payment ID, currency and total before marking the payment APPROVED.

## Financial and security choices

- **Money as integer cents** protects against floating-point rounding discrepancies. Example: 5000 cents = S$50.00.
- **Server-side amount** from `membership_plans.price_cents` prevents tampering with payment amounts in browser requests.
- **Checkout database transaction** makes order, payment and created event consistent (all succeed or all roll back).
- **Status database transaction** makes approval, membership activation and audit recording consistent.
- **Payment event key UNIQUE** supports webhook idempotency. Membership has `order_id UNIQUE` as extra duplicate protection.
- **Sessions** stored in MySQL, with HttpOnly/SameSite cookies. CSRF token guards state-changing form posts.
- **Passwords** are bcrypt hashed. Admin roles are created explicitly by the operator and cannot be chosen at registration.
- **Ownership checks** use the user ID from the authenticated session, not from the user's form input.
- **Refund state** updates are consistent, and the original membership is revoked on completion.

## Comparison: card provider vs QR-inspired alternative

| Consideration | Stripe sandbox card workflow | GymFlex QR-inspired demo |
|---|---|---|
| Source of result | Signed test webhook from actual payment provider | Local admin/development simulation only |
| Can collect real money? | No: test mode only | No: demo payload is not a payment instrument |
| Verification | Provider signature and checked session/amount | No external bank confirmation available |
| Payment activation | On verified APPROVED test payment | On explicitly simulated local result only |
| Production readiness | Further deployment, security tests and key configuration required | Not production-ready; would need approved real QR/PayNow provider with confirmation interface |

**No blockchain or cryptocurrency payment features are used.**

## Stripe/ngrok rebuild details

- Local MySQL schema name: `gymflex_stripe`, kept separate from earlier experiments.
- ngrok publishes `https://YOUR_NGROK_DOMAIN/webhooks/stripe`, forwarding to the local signed Express webhook at port 3000.
- `payment_intent.payment_failed` is an **attempt**, not necessarily a declined/closed Checkout Session; it is stored in `failed_payment_attempts`.
- The `checkout.session.expired` event or a verified Stripe API-expired session closes an unpaid order as `DECLINED`.
- Signed `checkout.session.completed` (only when `payment_status=paid`) is used to mark an order `PAID` and activate the purchased membership.
- The browser return URL cannot update payment state.
