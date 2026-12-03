require('dotenv').config();
const fs=require('node:fs');
const fail=[];const warn=[];
const env=process.env;
if(!fs.existsSync('.env'))fail.push('Missing .env: copy .env.example to .env first.');
for(const key of ['DB_USER','DB_PASSWORD','DB_NAME','SESSION_SECRET']){
  if(!env[key]||/REPLACE|YOUR_PRIVATE|CHOOSE_A_/i.test(env[key]))fail.push(`Set ${key} in your private .env.`);
}
if(env.DB_NAME!=='gymflex_stripe')fail.push('Use DB_NAME=gymflex_stripe for this fresh rebuild.');
if(env.DB_USER==='root')warn.push('Dedicated gymflex_stripe_app account recommended rather than MySQL root.');
if((env.SESSION_SECRET||'').length<32)fail.push('SESSION_SECRET must contain at least 32 characters.');
if(!env.STRIPE_SECRET_KEY?.startsWith('sk_test_')||/REPLACE/i.test(env.STRIPE_SECRET_KEY||''))warn.push('STRIPE_SECRET_KEY is missing or still a placeholder; Stripe checkout disabled.');
if(!env.STRIPE_WEBHOOK_SECRET?.startsWith('whsec_')||/REPLACE/i.test(env.STRIPE_WEBHOOK_SECRET||''))warn.push('STRIPE_WEBHOOK_SECRET is missing or placeholder; signed webhooks cannot be received.');
if(env.ENABLE_DEMO_PAYMENTS==='true')warn.push('DO NOT run ngrok while local mock/QR payment buttons are enabled. Use false.');
const appUrl=env.APP_URL||'';
try {const u=new URL(appUrl);if(!['http:','https:'].includes(u.protocol))throw 0;}catch(e){fail.push('APP_URL must be a valid http(s) URL.');}
for(const v of warn)console.log('WARNING:',v);
if(fail.length){for(const v of fail)console.error('ERROR:',v);process.exitCode=1;}
else console.log('Basic environment check passed. This does not verify MySQL credentials or Stripe network calls.');
