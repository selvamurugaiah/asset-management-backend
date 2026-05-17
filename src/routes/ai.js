const router = require('express').Router();
const ctrl = require('../controllers/aiController');
const { requireAuth } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

const aiLimiter = rateLimit({ windowMs: 60_000, max: 12 });

router.use(requireAuth);
router.post('/chat', aiLimiter, ctrl.chat);
router.post('/triage-incident', aiLimiter, ctrl.triageIncident);
router.get('/insights/dashboard', aiLimiter, ctrl.dashboardInsights);

module.exports = router;
