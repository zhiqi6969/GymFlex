# GymFlex: Specifications, Rules and Acceptance Criteria

## Problem, users and business need

Gym members need a convenient method to compare membership options, buy gym access, see the payment outcome and retain an accurate history of charges and refunds. Administrators need reliable records, basic payment monitoring and manageable plan information. GymFlex puts the payment workflow at the centre of an MVC web application.

**Roles:** Guest (view plans, register/login), Customer (purchase and review own records, request refund), Administrator (manage plans, view payment reporting, review monitoring alerts and refund requests).

**Payable items:** Day Pass (S$10 / 1 day), Monthly Pass (S$50 / 30 days), 3-Month Pass (S$135 / 90 days). These are starter database records, editable by an admin; prices are one-time charges and there is no automatic renewal.

## Functional requirements

| ID | Requirement |
|---|---|
| FR01 | Customers can register, log in and log out using server-side sessions. |
| FR02 | Guests and customers can browse active membership plans loaded from MySQL. |
| FR03 | Logged-in customers can select one plan and review its server-derived price and duration at checkout. |
| FR04 | One accepted checkout creates one pending order **and** related pending payment atomically. |
| FR05 | A customer can initiate Stripe test-mode checkout. A signed and validated provider event is required to approve a Stripe payment. |
| FR06 | The application stores and displays APPROVED, PENDING and DECLINED payment outcomes and relevant order status. |
| FR07 | Only approved orders activate the purchased membership. Declined/pending orders do not. |
| FR08 | Customers see only their own memberships, transactions, provider references and audit events. |
| FR09 | Approved customers can request refunds; an administrator can process eligible requests. |
| FR10 | Administrator can add, edit, activate/deactivate plans and see payments, refunds and reviewable alerts. |
| FR11 | A rule raises a database alert when an account receives 3+ payment declines within 10 minutes. |
| FR12 | A QR-inspired **clearly simulated** alternative is demonstrated locally; the report compares it with provider-based cards. |

## Non-functional requirements

| ID | Requirement |
|---|---|
| NFR01 | Passwords are hashed with bcrypt; no plain-text passwords stored. |
| NFR02 | Database operations use parameterized queries; money amounts are read on the server. |
| NFR03 | Forms use CSRF tokens; sessions use HttpOnly and SameSite cookies. |
| NFR04 | The layout adapts for phone and desktop screens. |
| NFR05 | Transaction and refund changes are atomic where related data must stay consistent. |
| NFR06 | Stripe uses test-mode credentials and verifies incoming webhook signatures. |
| NFR07 | Payment outcomes and refunds include persistent audit records. |
| NFR08 | `.env` credentials are excluded from Git; production must have a strong secret. |

## Business rules

1. A customer must be authenticated to create or view a personal order.
2. One checkout contains exactly one membership plan.
3. The user submits only the plan ID. The server reads active plan price and duration from MySQL.
4. The order saves price, plan name and duration **at purchase time** (historical snapshot).
5. An accepted checkout starts as PENDING and creates two linked records in a database transaction.
6. Stripe payment approval happens **only** after a valid matching signed test webhook, never from a redirect.
7. PENDING and DECLINED payments cannot activate access.
8. Refunds may be requested only on approved payments, and duplicate refund requests are rejected.
9. Refund completion updates the refund, order, payment and membership and records an audit event.
10. Three or more declined payments within 10 minutes generate an alert, without duplicating the same recent alert unnecessarily.
11. A customer cannot see any other customer's orders, even by guessing URL IDs.
12. Simulated card/QR outcomes are available **only in local development**, distinctly labelled, and are not evidence of money transfer.

## Acceptance criteria (for tests and screenshots)

| ID | Given / When | Expected result |
|---|---|---|
| AC01 | Guest registers with valid name, email and 10+ character password | Account stored with bcrypt hash; signed in as customer. |
| AC02 | Existing user enters incorrect credentials | Login refused with a non-disclosing message. |
| AC03 | Customer selects Monthly Pass | Checkout displays S$50.00 loaded from MySQL. |
| AC04 | Attacker posts an arbitrary price value in checkout form | Order still uses the plan price retrieved from MySQL. |
| AC05 | Customer creates order with valid plan | Order PENDING + payment PENDING + CREATED event; database transaction committed. |
| AC06 | Correct Stripe test webhook reports successful payment | Payment APPROVED; order PAID; membership ACTIVE; status event stored. |
| AC07 | Stripe checkout not completed, or async payment remains unpaid | Payment PENDING and no active membership. |
| AC08 | Valid decline event received | Payment DECLINED; order DECLINED; no membership created. |
| AC09 | User views other user's transaction ID | Denied with 404/not-found response. |
| AC10 | Same Stripe event arrives twice | Idempotency key prevents duplicated payment outcome event and membership. |
| AC11 | Three declined payments in a 10-minute window | Alert visible to admin and marked reviewable. |
| AC12 | Customer submits valid refund request on approved payment | Single REQUESTED record stored. |
| AC13 | Admin completes eligible test refund | Refund COMPLETED, payment REFUNDED, order REFUNDED, membership REVOKED, event recorded. |
| AC14 | User scans demo QR or triggers mock outcome | Result visibly labelled simulated; no claim of provider transfer. |
| AC15 | Admin updates plan fee | Newly created orders use new price; historical order totals remain unchanged. |

**Implementation distinction:** The classroom Week 3 PetCare example uses JSON and mock payments to learn API behavior; the C372 assessment additionally requires real sandbox integration, security, records, monitoring, refunds and deployment. The GymFlex code includes both a safe local mock path and Stripe test-mode integration; only Stripe test mode is intended to meet provider integration.
