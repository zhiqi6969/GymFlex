-- GymFlex schema: NON-DESTRUCTIVE. Run on a new or empty MySQL database.
-- For a clean build, run `npm run db:init` once. No DROP/TRUNCATE here.
CREATE DATABASE IF NOT EXISTS gymflex_stripe CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gymflex_stripe;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS membership_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(300) NOT NULL,
  price_cents INT UNSIGNED NOT NULL,
  duration_days INT UNSIGNED NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  plan_id INT NOT NULL,
  plan_name VARCHAR(80) NOT NULL,
  amount_cents INT UNSIGNED NOT NULL,
  duration_days INT UNSIGNED NOT NULL,
  status ENUM('PENDING','PAID','DECLINED','REFUNDED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (plan_id) REFERENCES membership_plans(id),
  INDEX idx_orders_user (user_id)
);
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL UNIQUE,
  provider ENUM('unselected','stripe_initializing','demo','stripe','qr_demo') NOT NULL DEFAULT 'unselected',
  provider_reference VARCHAR(191) NULL UNIQUE,
  amount_cents INT UNSIGNED NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'SGD',
  method VARCHAR(30) NOT NULL DEFAULT 'unselected',
  status ENUM('PENDING','APPROVED','DECLINED','REFUNDED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  INDEX idx_payment_status_time (status,updated_at)
);
CREATE TABLE IF NOT EXISTS memberships (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  order_id INT NOT NULL UNIQUE,
  plan_id INT NOT NULL,
  status ENUM('ACTIVE','REVOKED') NOT NULL DEFAULT 'ACTIVE',
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (plan_id) REFERENCES membership_plans(id),
  INDEX idx_membership_user (user_id,ends_at)
);
CREATE TABLE IF NOT EXISTS payment_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  payment_id INT NOT NULL,
  event_key VARCHAR(191) NOT NULL UNIQUE,
  event_type VARCHAR(80) NOT NULL,
  note VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (payment_id) REFERENCES payments(id)
);
CREATE TABLE IF NOT EXISTS monitoring_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  rule_code VARCHAR(60) NOT NULL,
  message VARCHAR(250) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_alert_user_time (user_id,created_at)
);
-- Auditable test-provider failed attempts (a decline does not immediately close Checkout).
CREATE TABLE IF NOT EXISTS failed_payment_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  payment_id INT NOT NULL,
  provider_event_id VARCHAR(191) NOT NULL UNIQUE,
  failure_code VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (payment_id) REFERENCES payments(id),
  INDEX idx_failed_payment_attempts_payment_time (payment_id,created_at)
);
CREATE TABLE IF NOT EXISTS refunds (
  id INT AUTO_INCREMENT PRIMARY KEY,
  payment_id INT NOT NULL UNIQUE,
  requested_by INT NOT NULL,
  processed_by INT NULL,
  amount_cents INT UNSIGNED NOT NULL,
  reason VARCHAR(255) NOT NULL,
  status ENUM('REQUESTED','PROCESSING','COMPLETED','FAILED') NOT NULL DEFAULT 'REQUESTED',
  provider_reference VARCHAR(191) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMP NULL,
  FOREIGN KEY (payment_id) REFERENCES payments(id),
  FOREIGN KEY (requested_by) REFERENCES users(id),
  FOREIGN KEY (processed_by) REFERENCES users(id)
);
