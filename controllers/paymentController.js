const db=require('../config/db');
const QRCode=require('qrcode');
const stripe=require('../services/stripeClient');
const orders=require('../models/orderModel');
const {applyStatus}=require('../services/paymentStatus');
const {makeEventKey}=require('../utils/business');
const {recordStripeFailure}=require('../services/stripeFailures');
const {notify}=require('../middleware/security');
async function ownedPending(req){
 const order=await orders.byId(req.params.id);
 if(!order||order.user_id!==req.session.user.id)throw Object.assign(new Error('Order not found.'),{status:404});
 if(order.payment_status!=='PENDING')throw Object.assign(new Error('This order is no longer pending.'),{status:409});
 return order;
}
exports.demo=async(req,res,next)=>{
 try{
  if(process.env.NODE_ENV==='production'||process.env.ENABLE_DEMO_PAYMENTS!=='true')return res.status(403).render('error',{title:'Demo disabled',message:'Simulated outcomes are disabled.'});
  const outcome=String(req.body.outcome||'');if(!['APPROVED','PENDING','DECLINED'].includes(outcome))throw Object.assign(new Error('Invalid outcome.'),{status:400});
  const o=await ownedPending(req);if(!['unselected','demo'].includes(o.provider))throw Object.assign(new Error('This order already uses another payment method.'),{status:409});
  await db.query(`UPDATE payments SET provider='demo',method='simulated_card',provider_reference=COALESCE(provider_reference,?) WHERE id=? AND status='PENDING'`,[makeEventKey('DEMO'),o.payment_id]);
  await applyStatus(o.payment_id,outcome,{note:'Simulated local payment outcome, no real provider transaction'});
  notify(req,outcome==='APPROVED'?'success':'warning',`SIMULATED ${outcome} payment outcome (no money transferred).`);
  res.redirect(`/orders/${o.id}/result`);
 }catch(e){next(e);}
};
exports.startQr=async(req,res,next)=>{
 try{
  if(process.env.NODE_ENV==='production'||process.env.ENABLE_DEMO_PAYMENTS!=='true')throw Object.assign(new Error('Simulated QR flow is disabled.'),{status:403});
  const o=await ownedPending(req);if(o.provider!=='unselected'&&o.provider!=='qr_demo')throw Object.assign(new Error('Payment method is already selected.'),{status:409});
  if(o.provider==='unselected')await db.query("UPDATE payments SET provider='qr_demo',method='demo_qr',provider_reference=? WHERE id=? AND status='PENDING'",[makeEventKey('GYMFLEX-QR-DEMO'),o.payment_id]);
  res.redirect(`/orders/${o.id}/qr`);
 }catch(e){next(e);}
};
exports.qr=async(req,res,next)=>{
 try{
  const o=await orders.byId(req.params.id);
  if(!o||o.user_id!==req.session.user.id||o.provider!=='qr_demo')return res.status(404).render('error',{title:'Not found',message:'QR demonstration not found.'});
  const payload=`GYMFLEX-SIMULATED-QR|${o.provider_reference}|SGD-${(o.amount_cents/100).toFixed(2)}|NOT-A-REAL-PAYMENT`;
  const img=await QRCode.toDataURL(payload,{margin:1,width:250});
  res.render('qr',{title:'Simulated QR payment',order:o,qr:img});
 }catch(e){next(e);}
};
// Claim the order before requesting a session to avoid two simultaneous Checkout sessions.
exports.stripeCheckout=async(req,res,next)=>{
 let paymentId=null;
 try{
  if(!stripe)throw Object.assign(new Error('Set a real Stripe sk_test_ key in .env before paying.'),{status:503});
  const o=await ownedPending(req);
  const [claim]=await db.query("UPDATE payments SET provider='stripe_initializing' WHERE id=? AND provider='unselected' AND status='PENDING'",[o.payment_id]);
  if(!claim.affectedRows)throw Object.assign(new Error('Checkout is already being initiated for this order. Refresh the page.'),{status:409});
  paymentId=o.payment_id;
  const base=process.env.APP_URL||'http://localhost:3000';
  if(!/^https?:\/\//.test(base))throw new Error('APP_URL must be an http:// or https:// URL');
  const checkout=await stripe.checkout.sessions.create({
   mode:'payment',payment_method_types:['card'],
   line_items:[{price_data:{currency:'sgd',unit_amount:o.amount_cents,product_data:{name:`GymFlex ${o.plan_name}`}},quantity:1}],
   client_reference_id:String(o.id),
   metadata:{orderId:String(o.id),paymentId:String(o.payment_id)},
   payment_intent_data:{metadata:{orderId:String(o.id),paymentId:String(o.payment_id)}},
   customer_email:req.session.user.email,
   success_url:`${base.replace(/\/$/,'')}/orders/${o.id}/result?session_id={CHECKOUT_SESSION_ID}`,
   cancel_url:`${base.replace(/\/$/,'')}/orders/${o.id}/pay`
  },{idempotencyKey:`gymflex-test-checkout-${o.payment_id}`});
  const [r]=await db.query("UPDATE payments SET provider='stripe',provider_reference=?,method='card' WHERE id=? AND provider='stripe_initializing' AND status='PENDING'",[checkout.id,o.payment_id]);
  if(!r.affectedRows)throw new Error('Unable to save Stripe Checkout reference safely. Contact admin.');
  paymentId=null;
  res.redirect(303,checkout.url);
 }catch(e){
  // Safe retry after API failure. Does not affect an already started checkout.
  if(paymentId)await db.query("UPDATE payments SET provider='unselected' WHERE id=? AND provider='stripe_initializing' AND status='PENDING'",[paymentId]).catch(()=>{});
  next(e);
 }
};
// Explicit test-session expiration is a provider-confirmed way to demonstrate DECLINED.
exports.cancelStripe=async(req,res,next)=>{
 try{
  if(!stripe)throw Object.assign(new Error('Stripe test mode not configured.'),{status:503});
  const o=await ownedPending(req);
  if(o.provider!=='stripe'||!o.provider_reference)throw Object.assign(new Error('No open Stripe Checkout session for this order.'),{status:409});
  const expired=await stripe.checkout.sessions.expire(o.provider_reference);
  if(expired.status!=='expired')throw Object.assign(new Error('Stripe Checkout could not be expired.'),{status:409});
  await applyStatus(o.payment_id,'DECLINED',{eventKey:`stripe-manual-expire-${expired.id}`,reference:expired.id,note:'Stripe TEST Checkout Session expired via provider API; order closed, not a card decline'});
  notify(req,'warning','Stripe TEST Checkout session expired. Order closed without a payment.');
  res.redirect(`/orders/${o.id}/result`);
 }catch(e){next(e);}
};
exports.stripeWebhook=async(req,res)=>{
 if(!stripe||!process.env.STRIPE_WEBHOOK_SECRET)return res.status(503).send('Test webhook configuration missing');
 let event;
 try{event=stripe.webhooks.constructEvent(req.body,req.headers['stripe-signature'],process.env.STRIPE_WEBHOOK_SECRET);}catch(e){return res.status(400).send('Invalid webhook signature');}
 if(event.livemode)return res.status(400).send('Only Stripe test-mode events accepted');
 if(event.type==='payment_intent.payment_failed'){
  try {
   const result=await recordStripeFailure(event);
   return res.json({received:true,recorded:result.recorded});
  } catch(e){console.error('Stripe failed-attempt event error:',e.message);return res.status(500).send('Failed-attempt tracking failed');}
 }
 const allowed={'checkout.session.completed':'APPROVED','checkout.session.async_payment_succeeded':'APPROVED','checkout.session.async_payment_failed':'DECLINED','checkout.session.expired':'DECLINED'};
 const outcome=allowed[event.type];if(!outcome)return res.json({received:true});
 const session=event.data.object;
 if((event.type==='checkout.session.completed'||event.type==='checkout.session.async_payment_succeeded')&&session.payment_status!=='paid')return res.json({received:true,pending:true});
 try{
  const paymentId=Number(session.metadata?.paymentId),orderId=Number(session.metadata?.orderId);
  if(!Number.isSafeInteger(paymentId)||!Number.isSafeInteger(orderId))return res.status(400).send('Missing metadata');
  const [r]=await db.query(`SELECT p.id,p.provider_reference,p.provider,o.id AS order_id,o.amount_cents FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.id=?`,[paymentId]);
  const p=r[0];
  if(!p||p.order_id!==orderId||p.provider!=='stripe'||p.provider_reference!==session.id||Number(session.amount_total)!==p.amount_cents||session.currency!=='sgd')return res.status(400).send('Payment details mismatch');
  await applyStatus(paymentId,outcome,{eventKey:`stripe-${event.id}`,reference:session.id,note:`Verified Stripe TEST webhook: ${event.type}`});
  res.json({received:true});
 }catch(e){console.error('Stripe webhook error:',e.message);res.status(500).send('Webhook processing failed');}
};
