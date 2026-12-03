const orderModel=require('../models/orderModel');
const planModel=require('../models/planModel');
const pool=require('../config/db');
const {isPositiveId}=require('../utils/business');
const {notify}=require('../middleware/security');
exports.dashboard=async(req,res,next)=>{try{res.render('dashboard',{title:'My dashboard',memberships:await orderModel.memberships(req.session.user.id)});}catch(e){next(e);}};
exports.checkout=async(req,res,next)=>{try{if(!isPositiveId(req.params.id))return res.status(400).render('error',{title:'Invalid plan',message:'Choose a valid plan.'});const plan=await planModel.byId(req.params.id);if(!plan)return res.status(404).render('error',{title:'Unavailable plan',message:'This plan is not available.'});res.render('checkout',{title:'Review checkout',plan});}catch(e){next(e);}};
exports.placeOrder=async(req,res,next)=>{try{const id=await orderModel.createOrder(req.session.user.id,req.params.id);notify(req,'success',`Order #${id} created. Choose a test payment method.`);res.redirect(`/orders/${id}/pay`);}catch(e){next(e);}};
exports.pay=async(req,res,next)=>{try{const order=await orderModel.byId(req.params.id);if(!order||order.user_id!==req.session.user.id)return res.status(404).render('error',{title:'Not found',message:'Order not found.'});res.render('pay',{title:'Choose a payment method',order});}catch(e){next(e);}};
exports.result=async(req,res,next)=>{try{const order=await orderModel.byId(req.params.id);if(!order||order.user_id!==req.session.user.id)return res.status(404).render('error',{title:'Not found',message:'Order not found.'});res.render('result',{title:'Payment result',order});}catch(e){next(e);}};
exports.transactions=async(req,res,next)=>{try{res.render('transactions',{title:'Transaction history',orders:await orderModel.forUser(req.session.user.id)});}catch(e){next(e);}};
exports.details=async(req,res,next)=>{try{const order=await orderModel.byId(req.params.id);if(!order||order.user_id!==req.session.user.id)return res.status(404).render('error',{title:'Not found',message:'Transaction not found.'});const [events]=await pool.query('SELECT event_type,note,created_at FROM payment_events WHERE payment_id=? ORDER BY created_at DESC',[order.payment_id]);const [refunds]=await pool.query('SELECT * FROM refunds WHERE payment_id=?',[order.payment_id]);res.render('details',{title:'Transaction details',order,events,refund:refunds[0]||null});}catch(e){next(e);}};
exports.requestRefund=async(req,res,next)=>{
 try{
  const paymentId=req.params.id;if(!isPositiveId(paymentId))throw Object.assign(new Error('Invalid payment ID.'),{status:400});
  const reason=String(req.body.reason||'').trim();if(reason.length<5||reason.length>255)throw Object.assign(new Error('Please provide a reason between 5 and 255 characters.'),{status:400});
  const conn=await pool.getConnection();
  try{
   await conn.beginTransaction();
   const [r]=await conn.query(`SELECT p.id,p.amount_cents,p.status,o.user_id,o.id AS order_id FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.id=? FOR UPDATE`,[paymentId]);
   const p=r[0];if(!p||p.user_id!==req.session.user.id||p.status!=='APPROVED')throw Object.assign(new Error('This payment is not eligible for a refund request.'),{status:403});
   const [existing]=await conn.query('SELECT id FROM refunds WHERE payment_id=?',[paymentId]);if(existing.length)throw Object.assign(new Error('A refund request already exists.'),{status:409});
   await conn.query('INSERT INTO refunds (payment_id,requested_by,amount_cents,reason) VALUES (?,?,?,?)',[paymentId,req.session.user.id,p.amount_cents,reason]);
   await conn.commit();notify(req,'success','Refund requested. An administrator will review it.');res.redirect(`/transactions/${p.order_id}`);
  }catch(e){await conn.rollback();throw e;}finally{conn.release();}
 }catch(e){next(e);}
};
