const key=process.env.STRIPE_SECRET_KEY;
if(key && !key.startsWith('sk_test_'))throw new Error('Only Stripe TEST MODE keys (sk_test_) are permitted in this assignment.');
module.exports=key && !key.includes('REPLACE') ? require('stripe')(key) : null;
