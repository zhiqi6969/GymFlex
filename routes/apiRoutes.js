const router = require('express').Router();
const {requireLogin} = require('../middleware/auth');
const c = require('../controllers/apiController');
router.get('/api/csrf', c.csrf);
router.get('/api/payments/prepare/:id', requireLogin, c.prepare);
router.post('/api/payments/mock', requireLogin, c.mock);
module.exports = router;
