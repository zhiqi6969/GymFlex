# Deployment and GitHub Preparation

## GitHub

1. Confirm `.gitignore` excludes `.env`, `node_modules`, local credentials and transient logs.
2. Open the project folder in VS Code. Run `git init`, `git add .`, `git commit -m "Initial GymFlex MVC, database and membership UI"`.
3. Create a private/public GitHub repository as your lecturer requires. Add remote URL using `git remote add origin <your actual repo url>`, then push your branch. Do not put credentials in GitHub.
4. Commit again after each verified milestone (authentication, checkout, provider integration, fraud, refunds, deployment).

## Render or similar platform

1. Configure a **public Node.js web service** pointing to this repository; build command `npm install`, start command `npm start`.
2. Provision a **MySQL database reachable from the web host**. Render's local filesystem and local Windows `127.0.0.1` database do not automatically provide a remote MySQL server. Set remote `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` using host environment settings.
3. Apply `database/schema.sql` and `database/seed.sql` **to that fresh remote database** before starting the site. Do not use production/live payment keys.
4. Set `NODE_ENV=production`, `APP_URL=https://your-actual-service-host`, `SESSION_SECRET` to a strong random string, and **only** Stripe TEST keys (`STRIPE_SECRET_KEY=sk_test_...`, `STRIPE_WEBHOOK_SECRET=whsec_...`).
5. Register your **public** `/webhooks/stripe` URL in Stripe test webhook settings. Verify test webhook events arrive and that the MySQL database is updated.
6. Because demo payments are disabled in production, test with the real Stripe test-mode provider integration.
7. Visit public app URL in incognito, register a *test* account, verify checkout, test webhook, payment status and history. Log results.
8. Include **both real links** (GitHub repo and live accessible service) in the final report and SA3 submission.

**Do not deploy with a MySQL root account, insecure SESSION_SECRET, demo credentials, a live Stripe key, or leaked passwords.** Use the principle of least privilege and rotate keys if they were exposed in screenshots. This is a school demonstration; real-world production would require additional operational security, privacy review and external-provider compliance.
