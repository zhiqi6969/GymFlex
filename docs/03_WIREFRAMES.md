# GymFlex key-screen wireframes (planning artefacts)

These low-fidelity sketches explain the planned screens and user journey. They are not actual browser screenshots.

## Home

```text
+-----------------------------------------------------------+
| GF GYMFLEX    Home   Memberships   Login   Join now       |
+-----------------------------------------------------------+
| TRAIN HARD. PAY SMART.           [ABSTRACT FITNESS HERO]   |
| Choose a plan. Check out.                                  |
| [Explore memberships] [Create account]                     |
+-----------------------------------------------------------+
| 01 Pick a plan   | 02 Review & checkout | 03 Track it      |
+-----------------------------------------------------------+
```

## Membership catalogue

```text
+-----------------------------------------------------------+
| Find your fit.                                            |
| [Day Pass]         [Monthly Pass]        [3-Month Pass]    |
| S$10 / 1 day       S$50 / 30 days       S$135 / 90 days  |
| [Choose]           [Choose]              [Choose]         |
+-----------------------------------------------------------+
```

## Checkout & payment choice

```text
+-----------------------------------------------------------+
| Review membership   | Order summary                       |
| Monthly Pass        | Monthly Pass                 S$50   |
| 30 days             | Total due                    S$50   |
|                     | [Create order and continue]          |
+-----------------------------------------------------------+
| Choose method: [Stripe TEST] [SIMULATED card] [SIM QR]     |
+-----------------------------------------------------------+
```

## Transaction detail

```text
+-----------------------------------------------------------+
| Transaction #42                   [APPROVED]                |
| Membership, amount, method, provider reference, timestamp |
| [Request refund]               Audit trail                |
|                                 - CREATED                  |
|                                 - APPROVED                 |
+-----------------------------------------------------------+
```

## Admin dashboard

```text
+-----------------------------------------------------------+
| Total | Approved | Pending | Declined | Refunded | Revenue|
+-----------------------------------------------------------+
| Recent payments table                                     |
+-----------------------------------------------------------+
| Manage plans          | Review fraud alerts               |
+-----------------------------------------------------------+
| Refund requests and processing                            |
+-----------------------------------------------------------+
```

### Page flow

`Home → Memberships → Login/Register → Checkout → Payment method → Result → Transaction history → (optional) Refund request`.

### Accessibility and usability

Forms have labels, the navbar has an accessible name, table headers identify columns, status is conveyed with readable text (not only color), and CSS has mobile-responsive breakpoints.
