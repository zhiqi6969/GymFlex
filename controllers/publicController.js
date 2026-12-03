const plans=require('../models/planModel');
exports.home=async(req,res,next)=>{try{res.render('index',{title:'Train stronger'});}catch(e){next(e);}};
exports.memberships=async(req,res,next)=>{try{res.render('memberships',{title:'Membership plans',plans:await plans.all()});}catch(e){next(e);}};
