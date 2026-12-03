const db=require('../config/db');
const stripe=require('../services/stripeClient');
const plans=require('../models/planModel');
const reports=require('../models/reportModel');
const {applyStatus,markRefundCompleted}=require('../services/paymentStatus');
const {notify}=require('../middleware/security');
const {isPositiveId}=require('../utils/business');
exports.dashboard=async(req,res,next)=>{try{res.render('admin',{title:'Admin dashboard',report:await reports.overview(),plans:await plans.all(false)});}catch(e){next(e);}};
function parsePlan(body){
 const name=String(body.name||'').trim(),description=String(body.description||'').trim(),price=String(body.price||''),days=Number(body.duration_days);
 if(name.length<3||name.length>80||description.length<5||description.length>300||!/^\d{1,4}(\.\d{1,2})?$/.test(price)||!Number.isSafeInteger(days)||days<1||days>3650)throw Object.assign(new Error('Enter a valid name, description, price in SGD, and duration in days.'),{status:400});
 const [a,b='']=price.split('.');const cents=Number(a)*100+Number((b+'00').slice(0,2));if(cents<1)throw Object.assign(new Error('Price must be positive.'),{status:400});
 return {name,description,cents,days,isActive:body.is_active==='on'?1:0};
}
exports.addPlan=async(req,res,next)=>{try{const p=parsePlan(req.body);await db.query('INSERT INTO membership_plans (name,description,price_cents,duration_days,is_active) VALUES (?,?,?,?,?)',[p.name,p.description,p.cents,p.days,1]);notify(req,'success','Membership plan added.');res.redirect('/admin');}catch(e){next(e);}};
exports.updatePlan=async(req,res,next)=>{try{if(!isPositiveId(req.params.id))throw Object.assign(new Error('Invalid plan ID'),{status:400});const p=parsePlan(req.body);await db.query('UPDATE membership_plans SET name=?,description=?,price_cents=?,duration_days=?,is_active=? WHERE id=?',[p.name,p.description,p.cents,p.days,p.isActive,req.params.id]);notify(req,'success','Membership plan updated.');res.redirect('/admin');}catch(e){next(e);}};
exports.reviewQr=async(req,res,next)=>{
 try{
  if(process.env.NODE_ENV==='production'||process.env.ENABLE_DEMO_PAYMENTS!=='true')throw Object.assign(new Error('Simulated QR review is disabled.'),{status:403});
  const id=req.params.id,outcome=String(req.body.outcome||'');
  if(!isPositiveId(id)||!['APPROVED','DECLINED'].includes(outcome))throw Object.assign(new Error('Invalid QR review.'),{status:400});
  const [r]=await db.query(`SELECT p.id,p.status,p.provider FROM payments p WHERE p.order_id=?`,[id]);
  if(!r.length||r[0].provider!=='qr_demo'||r[0].status!=='PENDING')throw Object.assign(new Error('Only pending simulated QR payments can be reviewed.'),{status:409});
  await applyStatus(r[0].id,outcome,{note:`Administrator-reviewed SIMULATED QR result (admin user ${req.session.user.id}); no real transfer verified`});
  notify(req,'success',`Simulated QR order #${id} set to ${outcome}.`);res.redirect('/admin');
 }catch(e){next(e);}
};
exports.reviewAlert=async(req,res,next)=>{try{await db.query('UPDATE monitoring_alerts SET reviewed_at=COALESCE(reviewed_at,NOW()) WHERE id=?',[req.params.id]);notify(req,'success','Monitoring alert reviewed.');res.redirect('/admin');}catch(e){next(e);}};
exports.processRefund=async(req,res,next)=>{
 try{
  const id=req.params.id;if(!isPositiveId(id))throw Object.assign(new Error('Invalid refund ID'),{status:400});
  const [r]=await db.query(`SELECT rf.*,p.provider,p.provider_reference,p.status AS payment_status FROM refunds rf JOIN payments p ON p.id=rf.payment_id WHERE rf.id=?`,[id]);
  const refund=r[0];if(!refund)throw Object.assign(new Error('Refund request not found.'),{status:404});
  if(refund.status==='COMPLETED'){notify(req,'warning','Refund already completed.');return res.redirect('/admin');}
  if(refund.payment_status!=='APPROVED')throw Object.assign(new Error('Only approved payments can be refunded.'),{status:409});
  let reference=`SIMULATED-REFUND-${refund.id}`;
  if(refund.provider==='stripe'){
   if(!stripe)throw Object.assign(new Error('Stripe test mode configuration missing.'),{status:503});
   let response;
   if(refund.status==='PROCESSING'&&refund.provider_reference){
    response=await stripe.refunds.retrieve(refund.provider_reference);
   }else{
    const session=await stripe.checkout.sessions.retrieve(refund.provider_reference);
    if(!session.payment_intent)throw Object.assign(new Error('Payment intent unavailable for refund.'),{status:409});
    response=await stripe.refunds.create({payment_intent:typeof session.payment_intent==='string'?session.payment_intent:session.payment_intent.id,reason:'requested_by_customer'},{idempotencyKey:`gymflex-test-refund-${refund.id}`});
   }
   reference=response.id;
   if(response.status!=='succeeded'){
    await db.query("UPDATE refunds SET status='PROCESSING',provider_reference=? WHERE id=?",[reference,refund.id]);
    notify(req,'warning','Stripe test refund is still processing; review later.');return res.redirect('/admin');
   }
  }else if(!['demo','qr_demo'].includes(refund.provider)){
   throw Object.assign(new Error('Unsupported refund provider.'),{status:409});
  }
  await markRefundCompleted(id,req.session.user.id,reference);
  notify(req,'success',`Refund #${id} completed (${refund.provider==='stripe'?'Stripe TEST':'SIMULATED'}).`);
  res.redirect('/admin');
 }catch(e){next(e);}
};
