const router=require('express').Router();const {requireLogin,requireAdmin}=require('../middleware/auth');const c=require('../controllers/adminController');
router.use(requireLogin,requireAdmin);
router.get('/',c.dashboard);
router.post('/plans',c.addPlan);
router.post('/plans/:id',c.updatePlan);
router.post('/orders/:id/review-qr',c.reviewQr);
router.post('/alerts/:id/review',c.reviewAlert);
router.post('/refunds/:id/process',c.processRefund);
module.exports=router;
