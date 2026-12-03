const mysql = require('mysql2/promise');
const mysqlOptions = require('../config/mysql-options');
const fs = require('fs');
const path = require('path');
(async () => {
  const requested = process.env.DB_NAME || 'gymflex_stripe';
  if (requested !== 'gymflex_stripe') throw new Error('This rebuild uses database name gymflex_stripe. Set DB_NAME=gymflex_stripe.');
  const connection = await mysql.createConnection({
    ...mysqlOptions(),
    multipleStatements: true
  });
  try {
    for (const file of ['schema.sql','seed.sql']) {
      const sql = fs.readFileSync(path.join(__dirname,'../database',file),'utf8');
      await connection.query(sql);
      console.log('Applied',file);
    }
    const [plans] = await connection.query('SELECT id,name,price_cents,duration_days FROM gymflex_stripe.membership_plans ORDER BY price_cents');
    console.table(plans);
    console.log('Database ready; no existing records were deleted.');
  } finally {await connection.end();}
})().catch(e=>{console.error('Database setup failed:',e.message);process.exitCode=1;});
