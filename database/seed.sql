USE gymflex_stripe;
-- UNIQUE name + INSERT IGNORE makes rerunning this file safe (no duplicate plans).
INSERT IGNORE INTO membership_plans (name,description,price_cents,duration_days) VALUES
('Day Pass','One-day gym access, perfect for trying GymFlex.',1000,1),
('Monthly Pass','30 days of gym access for your regular training.',5000,30),
('3-Month Pass','90 days of gym access at a lower effective monthly price.',13500,90);
