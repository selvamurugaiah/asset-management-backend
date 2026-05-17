const router = require('express').Router();
const ctrl = require('../controllers/transferController');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.get('/', ctrl.list);
router.post('/', ctrl.create);
router.post('/:id/approve', requireRole('admin', 'manager'), ctrl.approve);
router.post('/:id/reject', requireRole('admin', 'manager'), ctrl.reject);
router.post('/:id/complete', requireRole('admin', 'manager'), ctrl.complete);

module.exports = router;
