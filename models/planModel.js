const db=require('../config/db');
async function all(activeOnly=true){const [r]=await db.query(`SELECT id,name,description,price_cents,duration_days,is_active FROM membership_plans ${activeOnly?'WHERE is_active=1':''} ORDER BY price_cents`);return r;}
async function byId(id,activeOnly=true){const [r]=await db.query(`SELECT * FROM membership_plans WHERE id=? ${activeOnly?'AND is_active=1':''}`,[id]);return r[0]||null;}
module.exports={all,byId};
