const db=require('../config/db');
async function overview(){
 const [[stats]] = await db.query(`SELECT COUNT(*) AS total,COALESCE(SUM(status='APPROVED'),0) AS approved_count,COALESCE(SUM(status='PENDING'),0) AS pending_count,COALESCE(SUM(status='DECLINED'),0) AS declined_count,COALESCE(SUM(status='REFUNDED'),0) AS refunded_count,COALESCE(SUM(CASE WHEN status='APPROVED' THEN amount_cents ELSE 0 END),0) AS net_approved_cents FROM payments`);
 const [payments]=await db.query(`SELECT p.*,o.user_id,o.plan_name,u.email FROM payments p JOIN orders o ON o.id=p.order_id JOIN users u ON u.id=o.user_id ORDER BY p.created_at DESC LIMIT 100`);
 const [alerts]=await db.query(`SELECT a.*,u.email FROM monitoring_alerts a JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT 50`);
 const [refunds]=await db.query(`SELECT rf.*,p.provider,p.provider_reference AS payment_ref,o.plan_name,u.email FROM refunds rf JOIN payments p ON p.id=rf.payment_id JOIN orders o ON o.id=p.order_id JOIN users u ON u.id=o.user_id ORDER BY rf.created_at DESC LIMIT 50`);
 return {stats,payments,alerts,refunds};
}
module.exports={overview};
