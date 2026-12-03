require('dotenv').config();
const express=require('express');
const path=require('path');
const session=require('express-session');
const mysql=require('mysql2/promise');
const MySQLStore=require('express-mysql-session')(session);
const mysqlOptions=require('./config/mysql-options');
const {rateLimit}=require('express-rate-limit');
const {globals,csrfGuard}=require('./middleware/security');
const {centsToSGD,dateLabel}=require('./utils/business');
const paymentController=require('./controllers/paymentController');
const app=express();
if(process.env.NODE_ENV==='production'){
 if(!process.env.SESSION_SECRET||process.env.SESSION_SECRET.length<32||process.env.SESSION_SECRET.startsWith('REPLACE_')) throw new Error('Set a strong SESSION_SECRET before production deployment.');
 app.set('trust proxy',1);
}
app.disable('x-powered-by');
app.get('/health',(req,res)=>res.json({ok:true}));
app.set('view engine','ejs');
app.set('views',path.join(__dirname,'views'));
app.locals.money=centsToSGD;
app.locals.dateLabel=dateLabel;
// Stripe needs the raw request body for signature verification BEFORE any body parser.
app.post('/webhooks/stripe',express.raw({type:'application/json',limit:'128kb'}),paymentController.stripeWebhook);
app.use(express.urlencoded({extended:false,limit:'25kb'}));
app.use(express.json({limit:'25kb'}));
app.use(express.static(path.join(__dirname,'public')));
// The session store only forwards a subset of MySQL options when it creates its own pool.
const sessionPool = mysql.createPool({
  ...mysqlOptions('gymflex_app'),
  database: process.env.DB_NAME || 'gymflex'
});
const store = new MySQLStore({
  createDatabaseTable: true,
  endConnectionOnClose: true,
  schema: { tableName: 'web_sessions' }
}, sessionPool);
app.use(session({
  name:'gymflex.sid',secret:process.env.SESSION_SECRET||'UNSAFE_DEVELOPMENT_ONLY_CHANGE_ME',
  resave:false,saveUninitialized:false,store,
  cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:24*60*60*1000}
}));
app.use(globals);
app.use(csrfGuard);
app.use((req,res,next)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');next();});
const authLimiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false});
app.use('/',require('./routes/publicRoutes'));
app.use(['/login','/register'],authLimiter);
app.use('/',require('./routes/authRoutes'));
app.use('/',require('./routes/customerRoutes'));
app.use('/',require('./routes/paymentRoutes'));
app.use('/',require('./routes/apiRoutes'));
app.use('/admin',require('./routes/adminRoutes'));
app.use((req,res)=>res.status(404).render('error',{title:'Page not found',message:'The page does not exist.'}));
app.use((err,req,res,next)=>{console.error('[GymFlex]',err.code||err.name||'Error',err.message);if(res.headersSent)return next(err);res.status(err.status||500).render('error',{title:'Something went wrong',message:process.env.NODE_ENV==='production'?'Please try again later.':err.message});});
const PORT=Number(process.env.PORT||3000);
if(require.main===module)app.listen(PORT,()=>console.log(`GymFlex running at http://localhost:${PORT}`));
module.exports=app;
