// Stripe Checkout can remain open after a declined card attempt.
// Record attempts for monitoring without marking the order DECLINED prematurely.
const db = require('../config/db');
async function recordStripeFailure(event){
  if(event.type!=='payment_intent.payment_failed' || event.livemode) return {recorded:false};
  const pi = event.data.object;
  const paymentId=Number(pi.metadata?.paymentId);
  const orderId=Number(pi.metadata?.orderId);
  if(!Number.isSafeInteger(paymentId)||paymentId<1||!Number.isSafeInteger(orderId)||orderId<1) return {recorded:false};
  const conn=await db.getConnection();
  try {
    await conn.beginTransaction();
    const [rows]=await conn.query(`SELECT p.id,p.status,p.provider,p.amount_cents,o.id AS order_id,o.user_id
       FROM payments p JOIN orders o ON p.order_id=o.id WHERE p.id=? FOR UPDATE`,[paymentId]);
    const p=rows[0];
    if(!p||p.order_id!==orderId||p.provider!=='stripe'||p.amount_cents!==pi.amount||pi.currency!=='sgd'){
      throw new Error('Stripe failed-attempt metadata or amount mismatch');
    }
    const failure=String(pi.last_payment_error?.decline_code||pi.last_payment_error?.code||'card_payment_failed').slice(0,80);
    const [write]=await conn.query(`INSERT IGNORE INTO failed_payment_attempts(payment_id,provider_event_id,failure_code)
      VALUES (?,?,?)`,[paymentId,event.id,failure]);
    if(write.affectedRows){
      await conn.query('INSERT IGNORE INTO payment_events(payment_id,event_key,event_type,note) VALUES (?,?,?,?)',
        [paymentId,`stripe-${event.id}`,'DECLINE_ATTEMPT',`Stripe TEST payment attempt failed: ${failure}`]);
      const [counts]=await conn.query(`SELECT COUNT(*) AS n FROM failed_payment_attempts a
        JOIN payments p ON p.id=a.payment_id JOIN orders o ON o.id=p.order_id
        WHERE o.user_id=? AND a.created_at>=DATE_SUB(NOW(),INTERVAL 10 MINUTE)`,[p.user_id]);
      if(counts[0].n>=3){
        const [alerts]=await conn.query(`SELECT id FROM monitoring_alerts
          WHERE user_id=? AND rule_code='STRIPE_THREE_FAILURES_10M'
          AND created_at>=DATE_SUB(NOW(),INTERVAL 10 MINUTE) LIMIT 1`,[p.user_id]);
        if(!alerts.length)await conn.query(`INSERT INTO monitoring_alerts(user_id,rule_code,message)
          VALUES (?,'STRIPE_THREE_FAILURES_10M','Three or more Stripe test failed card attempts within ten minutes')`,[p.user_id]);
      }
    }
    await conn.commit();
    return {recorded:Boolean(write.affectedRows)};
  }catch(e){await conn.rollback();throw e;}finally{conn.release();}
}
module.exports={recordStripeFailure};
