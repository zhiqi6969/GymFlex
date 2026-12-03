const pool = require('../config/db');
(async () => {
  const [rows] = await pool.query('SELECT id,name,price_cents,duration_days FROM membership_plans ORDER BY price_cents');
  console.log('Connected to GymFlex MySQL successfully.');
  console.table(rows);
  const [tables] = await pool.query('SHOW TABLES');
  console.log(`Found ${tables.length} GymFlex database tables.`);
})().catch(error => {console.error('GymFlex database check failed:', error.message); process.exitCode = 1;})
  .finally(() => pool.end());
