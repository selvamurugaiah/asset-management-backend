const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/dashboardController');

router.get('/summary', requireAuth, ctrl.summary);

module.exports = router;
