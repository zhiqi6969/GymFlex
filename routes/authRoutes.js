const router=require('express').Router();const c=require('../controllers/authController');
router.get('/register',c.registerForm);router.post('/register',c.register);
router.get('/login',c.loginForm);router.post('/login',c.login);
router.post('/logout',c.logout);
module.exports=router;
