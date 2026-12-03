// A database transaction keeps a payment, order, membership and audit event consistent.
const db=require('../config/db');
const {makeEventKey}=require('../utils/business');
async function applyStatus(paymentId,newStatus,{eventKey,reference,note}={}){
 if(!['APPROVED','PENDING','DECLINED'].includes(newStatus))throw new Error('Unsupported payment outcome.');
 const conn=await db.getConnection();
 try {
  await conn.beginTransaction();
  const [rows]=await conn.query(`SELECT p.*,o.user_id,o.plan_id,o.duration_days,o.status AS order_status FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.id=? FOR UPDATE`,[paymentId]);
  const p=rows[0];if(!p)throw Object.assign(new Error('Payment not found.'),{status:404});
  const key=eventKey||makeEventKey('payment');
  const [seen]=await conn.query('SELECT id FROM payment_events WHERE event_key=?',[key]);
  if(seen.length){await conn.commit();return {alreadyProcessed:true,status:p.status};}
  if(p.status==='REFUNDED'||(p.status==='APPROVED'&&newStatus!=='APPROVED')||(p.status==='DECLINED'&&newStatus==='APPROVED')){
   throw Object.assign(new Error('Payment cannot transition from its current status.'),{status:409});
  }
  if(p.status!==newStatus){
   await conn.query('UPDATE payments SET status=?,provider_reference=COALESCE(?,provider_reference) WHERE id=?',[newStatus,reference||null,paymentId]);
   if(newStatus==='APPROVED'){
    await conn.query("UPDATE orders SET status='PAID' WHERE id=?",[p.order_id]);
    await conn.query(`INSERT IGNORE INTO memberships (user_id,order_id,plan_id,status,starts_at,ends_at) VALUES (?,?,?,'ACTIVE',NOW(),DATE_ADD(NOW(),INTERVAL ? DAY))`,[p.user_id,p.order_id,p.plan_id,p.duration_days]);
   }
   if(newStatus==='DECLINED'){
    await conn.query("UPDATE orders SET status='DECLINED' WHERE id=?",[p.order_id]);
    const [counts]=await conn.query(`SELECT COUNT(*) AS n FROM payments pa JOIN orders o ON o.id=pa.order_id WHERE o.user_id=? AND pa.status='DECLINED' AND pa.updated_at>=DATE_SUB(NOW(),INTERVAL 10 MINUTE)`,[p.user_id]);
    if(counts[0].n>=3){
     const [old]=await conn.query(`SELECT id FROM monitoring_alerts WHERE user_id=? AND rule_code='THREE_DECLINES_10M' AND created_at>=DATE_SUB(NOW(),INTERVAL 10 MINUTE) LIMIT 1`,[p.user_id]);
     if(!old.length)await conn.query(`INSERT INTO monitoring_alerts (user_id,rule_code,message) VALUES (?,'THREE_DECLINES_10M','Three or more declined payments within ten minutes')`,[p.user_id]);
    }
   }
  }
  await conn.query('INSERT INTO payment_events (payment_id,event_key,event_type,note) VALUES (?,?,?,?)',[paymentId,key,newStatus,String(note||'Payment outcome recorded').slice(0,255)]);
  await conn.commit();return {alreadyProcessed:false,status:newStatus};
 }catch(e){await conn.rollback();throw e;}finally{conn.release();}
}
async function markRefundCompleted(refundId,processedBy,providerReference){
 const conn=await db.getConnection();
 try{
  await conn.beginTransaction();
  const [r]=await conn.query(`SELECT rf.*,p.order_id,p.status AS payment_status FROM refunds rf JOIN payments p ON p.id=rf.payment_id WHERE rf.id=? FOR UPDATE`,[refundId]);
  const rf=r[0];if(!rf)throw Object.assign(new Error('Refund request not found.'),{status:404});
  if(rf.status==='COMPLETED'){await conn.commit();return false;}
  if(rf.payment_status!=='APPROVED')throw Object.assign(new Error('Only approved payments can be refunded.'),{status:409});
  await conn.query(`UPDATE refunds SET status='COMPLETED',processed_by=?,provider_reference=?,processed_at=NOW() WHERE id=?`,[processedBy,providerReference,refundId]);
  await conn.query(`UPDATE payments SET status='REFUNDED' WHERE id=?`,[rf.payment_id]);
  await conn.query(`UPDATE orders SET status='REFUNDED' WHERE id=?`,[rf.order_id]);
  await conn.query(`UPDATE memberships SET status='REVOKED' WHERE order_id=?`,[rf.order_id]);
  await conn.query(`INSERT INTO payment_events (payment_id,event_key,event_type,note) VALUES (?,?,?,?)`,[rf.payment_id,makeEventKey('refund'),'REFUNDED',`Refund ${refundId} completed`]);
  await conn.commit();return true;
 }catch(e){await conn.rollback();throw e;}finally{conn.release();}
}
module.exports={applyStatus,markRefundCompleted};
