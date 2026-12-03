const crypto=require('node:crypto');
function globals(req,res,next){
  if(!req.session.csrfToken) req.session.csrfToken=crypto.randomBytes(32).toString('hex');
  res.locals.csrfToken=req.session.csrfToken;
  res.locals.user=req.session.user||null;
  res.locals.flash=req.session.flash||null;
  delete req.session.flash;
  res.locals.demoEnabled=process.env.NODE_ENV!=='production'&&process.env.ENABLE_DEMO_PAYMENTS==='true';
  res.locals.stripeEnabled=Boolean(process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_') && !process.env.STRIPE_SECRET_KEY.includes('REPLACE'));
  next();
}
function csrfGuard(req,res,next){
  if(!['POST','PUT','PATCH','DELETE'].includes(req.method))return next();
  const expected=Buffer.from(req.session.csrfToken||'','utf8');
  const actual=Buffer.from(typeof req.body?._csrf==='string'?req.body._csrf:'','utf8');
  if(expected.length!==actual.length||!expected.length||!crypto.timingSafeEqual(expected,actual))
    return res.status(403).render('error',{title:'Invalid form token',message:'The form expired. Reload the page and try again.'});
  next();
}
function notify(req,kind,message){req.session.flash={kind,message};}
module.exports={globals,csrfGuard,notify};
