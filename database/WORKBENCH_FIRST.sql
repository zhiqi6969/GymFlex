-- GYMFLEX STRIPE REBUILD: run in MySQL Workbench while signed in as your admin/root account.
-- IMPORTANT: Replace BOTH password placeholders with a new PRIVATE password before running.
-- Do not show the password in screenshots and do not upload this edited script to GitHub.
-- This creates NEW database gymflex_stripe, leaving any old gymflex database intact.
CREATE DATABASE IF NOT EXISTS gymflex_stripe CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'gymflex_stripe_app'@'localhost' IDENTIFIED BY 'Y3y4y5y6y7y8#';
ALTER USER 'gymflex_stripe_app'@'localhost' IDENTIFIED BY 'Y3y4y5y6y7y8#';
GRANT ALL PRIVILEGES ON gymflex_stripe.* TO 'gymflex_stripe_app'@'localhost';
SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME='gymflex_stripe';
SHOW GRANTS FOR 'gymflex_stripe_app'@'localhost';
-- You can now open a NEW Workbench connection with
-- user gymflex_stripe_app / host 127.0.0.1 / port 3306 to Test Connection.
-- Next: copy .env.example to .env in VS Code and enter the same password there.
-- Then run npm run db:init; SQL Workbench should not manually insert the plans.
