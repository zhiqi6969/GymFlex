const router=require('express').Router();const {requireLogin}=require('../middleware/auth');const c=require('../controllers/paymentController');
router.use(requireLogin);
router.post('/payments/:id/demo',c.demo);
router.post('/payments/:id/stripe',c.stripeCheckout);
router.post('/payments/:id/stripe-expire',c.cancelStripe);
router.post('/payments/:id/qr',c.startQr);
router.get('/orders/:id/qr',c.qr);
module.exports=router;
