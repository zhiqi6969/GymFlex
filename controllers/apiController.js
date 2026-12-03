// Adapted from the PetCareAppMVC Week 3 GET prepare + POST mock API lesson.
// These are learning/testing endpoints, NOT actual payment-provider integration.
const planModel = require('../models/planModel');
const orderModel = require('../models/orderModel');
const db = require('../config/db');
const {applyStatus} = require('../services/paymentStatus');
const {isPositiveId,makeEventKey} = require('../utils/business');
exports.csrf = (req,res) => res.json({csrfToken: req.session.csrfToken, signedIn: Boolean(req.session.user)});
exports.prepare = async (req,res,next) => {
  try {
    if (!isPositiveId(req.params.id)) return res.status(400).json({error:'Invalid membership plan ID'});
    const p = await planModel.byId(req.params.id);
    if (!p) return res.status(404).json({error:'Membership plan not available'});
    return res.json({planId:p.id,planName:p.name,amountCents:p.price_cents,currency:'SGD',durationDays:p.duration_days,source:'server_database',readyForCheckout:true});
  } catch (error) {next(error);}
};
exports.mock = async (req,res,next) => {
  try {
    if(process.env.NODE_ENV==='production'||process.env.ENABLE_DEMO_PAYMENTS!=='true')return res.status(403).json({error:'Mock payment disabled'});
    const {orderId,outcome} = req.body;
    if(!isPositiveId(orderId)||!['APPROVED','PENDING','DECLINED'].includes(outcome))return res.status(400).json({error:'Valid orderId and outcome are required'});
    const o = await orderModel.byId(orderId);
    if(!o||o.user_id!==req.session.user.id)return res.status(404).json({error:'Order not found'});
    if(o.payment_status!=='PENDING'||!['unselected','demo'].includes(o.provider))return res.status(409).json({error:'Order is not eligible for mock outcome'});
    await db.query("UPDATE payments SET provider='demo',method='simulated_card',provider_reference=COALESCE(provider_reference,?) WHERE id=? AND status='PENDING'",[makeEventKey('API-DEMO'),o.payment_id]);
    const result=await applyStatus(o.payment_id,outcome,{note:'SIMULATED Postman mock payment API; no actual provider transaction'});
    return res.json({orderId:o.id,paymentId:o.payment_id,status:result.status,simulated:true,moneyTransferred:false});
  } catch (error) {next(error);}
};
