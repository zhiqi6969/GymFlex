# PetCareAppMVC → GymFlex: Postman Practice

This feature uses the same Week 3 classroom idea: a JSON **GET payment preparation** endpoint, followed by a JSON **POST mock payment**. It is a learning tool, **not evidence of a real payment provider**; Stripe test-mode integration is provided separately.

## Prerequisites

1. Start GymFlex with a working database and `ENABLE_DEMO_PAYMENTS=true` in **development**.
2. Open the GymFlex web app; register or log in as a customer so a session cookie is created.
3. Create an order through the website; write down its order ID from `/orders/:id/pay`.
4. In **Postman Desktop**, log in using a new Postman session: first **GET** `http://localhost:3000/api/csrf` to retrieve `_csrf` token and cookie; then **POST** `http://localhost:3000/login` (x-www-form-urlencoded body: `_csrf`, `email`, `password`) using the same cookie jar. Get `/api/csrf` again if your session changed after login.

## Test 1: GET preparation

`GET http://localhost:3000/api/payments/prepare/2`

The numeric ID depends on the plan row generated in MySQL. For a valid active plan, expected JSON has the following shape:

```json
{
  "planId": 2,
  "planName": "Monthly Pass",
  "amountCents": 5000,
  "currency": "SGD",
  "durationDays": 30,
  "source": "server_database",
  "readyForCheckout": true
}
```

The ID and amount are examples: verify against your actual seeded database. Invalid IDs should return HTTP 400; an unavailable plan should return HTTP 404.

## Test 2: POST mock outcome

`POST http://localhost:3000/api/payments/mock` with `Content-Type: application/json` and the **same session cookie**.

```json
{
  "_csrf": "PASTE_YOUR_CSRF_TOKEN_FROM_GET_API_CSRF",
  "orderId": 1,
  "outcome": "DECLINED"
}
```

Use an order that belongs to the logged-in customer and is PENDING. `orderId: 1` is an illustrative value, not a hardcoded record. Expected success JSON includes `status`, `simulated: true` and `moneyTransferred: false`.

Repeat with **new pending orders** for APPROVED/PENDING/DECLINED. **A declined or approved payment cannot simply be reset to pending**; this protects the transaction state machine. A mock outcome is not a real-money movement and is disabled in production.

## C372 learning outcomes demonstrated

- Distinguish browser views and JSON APIs.
- Distinguish GET and POST requests and HTTP status codes.
- Trust the membership price returned by the server, not an amount typed into the request.
- Map payment outcomes to business states.
- Explain why a PENDING transaction must not activate membership.
- Save/Postman screenshots and compare them with the specification's acceptance criteria.
