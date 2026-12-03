const router=require('express').Router();const c=require('../controllers/publicController');
router.get('/',c.home);router.get('/memberships',c.memberships);module.exports=router;
