const router = require('express').Router();
const ctrl = require('../controllers/maintenanceController');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.get('/', ctrl.list);
router.post('/', requireRole('admin', 'manager'), ctrl.create);
router.post('/:id/complete', requireRole('admin', 'manager'), ctrl.complete);
router.delete('/:id', requireRole('admin'), ctrl.remove);

module.exports = router;
