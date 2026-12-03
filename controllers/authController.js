const bcrypt=require('bcryptjs');
const model=require('../models/userModel');
const {validEmail,validPassword}=require('../utils/business');
const {notify}=require('../middleware/security');
exports.registerForm=(req,res)=>res.render('register',{title:'Create account'});
exports.loginForm=(req,res)=>res.render('login',{title:'Log in'});
exports.register=async(req,res,next)=>{
 try{
  const name=String(req.body.name||'').trim(),email=String(req.body.email||'').trim().toLowerCase(),password=req.body.password;
  if(name.length<2||name.length>100||!validEmail(email)||!validPassword(password))throw Object.assign(new Error('Enter a valid name, email and a password of at least 10 characters.'),{status:400});
  if(await model.byEmail(email))throw Object.assign(new Error('An account with this email already exists.'),{status:409});
  const id=await model.create(name,email,await bcrypt.hash(password,12));
  req.session.regenerate(err=>{if(err)return next(err);req.session.user={id,name,email,role:'customer'};notify(req,'success','Account created successfully.');res.redirect('/dashboard');});
 }catch(e){if(e.code==='ER_DUP_ENTRY')e=Object.assign(new Error('An account with this email already exists.'),{status:409});next(e);}
};
exports.login=async(req,res,next)=>{
 try{
  const email=String(req.body.email||'').trim().toLowerCase(),password=String(req.body.password||'');
  const account=await model.byEmail(email);
  if(!account||!await bcrypt.compare(password,account.password_hash)){
   notify(req,'warning','Incorrect email or password.');return res.redirect('/login');
  }
  req.session.regenerate(err=>{if(err)return next(err);req.session.user={id:account.id,name:account.name,email:account.email,role:account.role};notify(req,'success','Welcome back!');res.redirect(account.role==='admin'?'/admin':'/dashboard');});
 }catch(e){next(e);}
};
exports.logout=(req,res,next)=>req.session.destroy(err=>{if(err)return next(err);res.clearCookie('gymflex.sid');res.redirect('/');});
