const db=require('../config/db');
const {isPositiveId,makeEventKey}=require('../utils/business');
async function createOrder(userId,planId){
 if(!isPositiveId(planId))throw Object.assign(new Error('Invalid membership plan.'),{status:400});
 const conn=await db.getConnection();
 try{
  await conn.beginTransaction();
  const [plans]=await conn.query('SELECT * FROM membership_plans WHERE id=? AND is_active=1',[planId]);
  const p=plans[0];if(!p)throw Object.assign(new Error('This membership plan is unavailable.'),{status:404});
  const [order]=await conn.query('INSERT INTO orders (user_id,plan_id,plan_name,amount_cents,duration_days) VALUES (?,?,?,?,?)',[userId,p.id,p.name,p.price_cents,p.duration_days]);
  const [payment]=await conn.query('INSERT INTO payments (order_id,amount_cents) VALUES (?,?)',[order.insertId,p.price_cents]);
  await conn.query('INSERT INTO payment_events (payment_id,event_key,event_type,note) VALUES (?,?,?,?)',[payment.insertId,makeEventKey('order'),'CREATED','Order and pending payment created from server-side plan price']);
  await conn.commit();return order.insertId;
 }catch(e){await conn.rollback();throw e;}finally{conn.release();}
}
async function byId(id){const [r]=await db.query(`SELECT o.*,p.id AS payment_id,p.status AS payment_status,p.provider,p.provider_reference,p.method FROM orders o INNER JOIN payments p ON p.order_id=o.id WHERE o.id=?`,[id]);return r[0]||null;}
async function forUser(userId){const [r]=await db.query(`SELECT o.*,p.id AS payment_id,p.status AS payment_status,p.provider,p.provider_reference,p.method,rf.id AS refund_id,rf.status AS refund_status FROM orders o JOIN payments p ON p.order_id=o.id LEFT JOIN refunds rf ON rf.payment_id=p.id WHERE o.user_id=? ORDER BY o.created_at DESC`,[userId]);return r;}
async function memberships(userId){const [r]=await db.query(`SELECT m.*,o.plan_name,CASE WHEN m.status='REVOKED' THEN 'REVOKED' WHEN m.ends_at<=NOW() THEN 'EXPIRED' ELSE 'ACTIVE' END AS current_status FROM memberships m JOIN orders o ON o.id=m.order_id WHERE m.user_id=? ORDER BY m.ends_at DESC`,[userId]);return r;}
module.exports={createOrder,byId,forUser,memberships};
