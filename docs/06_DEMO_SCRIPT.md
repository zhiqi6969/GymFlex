# ~7-Minute GymFlex Demonstration Script (Rehearsal Draft)

**Important:** Demonstrate only verified features. The actual recording, personal explanation and screenshots must be made by the student. Keep the recorded video under the assessment's ~7-minute maximum.

| Time | Show on screen | Suggested speaking notes |
|---|---|---|
| 0:00–0:40 | Home and pricing | "This is GymFlex, my C372 gym membership system. It solves manual membership signup and payment tracking. Customers select a day, month or three-month pass and pay online." |
| 0:40–1:20 | MVC folders and MySQL Workbench | "I used the same MVC pattern as PetCareApp: routes receive requests, controllers validate, models access MySQL, and EJS renders the views. MySQL stores customers, plans, orders and payments." |
| 1:20–2:10 | Register/login, plan cards, checkout | "The customer signs in, chooses the Monthly Pass, and sees S$50. The server obtains this price from MySQL; the browser cannot decide what amount to pay." |
| 2:10–3:20 | New pending order, Stripe TEST checkout, signed webhook, result | "Creating the order also creates a pending payment. Stripe test mode handles the test card screen. An authenticated provider webhook—not the browser redirect—verifies the outcome and activates the membership only when approved." |
| 3:20–4:00 | Transaction history and detail | "Each payment stores the provider reference, method, amount, status, timestamp and audit events. Customers can access only their own records." |
| 4:00–4:45 | Declined or pending status; monitoring alerts | "A declined payment leaves membership inactive. Three declines within ten minutes raise a monitoring alert. The admin can review it." |
| 4:45–5:35 | Refund request and admin processing | "The customer submits an eligible refund request. The admin processes a Stripe test refund or a clearly simulated local refund. The payment is refunded and the membership is revoked, with an audit event." |
| 5:35–6:05 | Local QR-inspired demonstration | "This QR screen is a **simulation only**, not PayNow. A real QR payment would require a bank or provider confirmation, unlike the signed card-provider event I implemented for Stripe test mode." |
| 6:05–6:40 | Admin report, security and GitHub | "The admin dashboard reports payments and statuses from MySQL. Security controls include password hashing, session permissions, CSRF and server-side pricing. I used regular commits and deployed the project at [real link only after done]." |
| 6:40–6:55 | Summary | "GymFlex demonstrates the full payment lifecycle: selection, checkout, provider result, recordkeeping, monitoring and refund. [State one actual challenge and lesson learned]." |

**Evidence to record beforehand:** passing unit tests, three database-backed plan cards, pending/approved/declined outcomes, Stripe test webhook and provider evidence, audit history, fraud alert, refund, admin reporting, GitHub and public deployed app. If Stripe integration or deployment isn't verified, say it is incomplete rather than narrating it as completed.
