const router = require('express').Router();
const ctrl = require('../controllers/assignmentController');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.post('/', requireRole('admin', 'manager'), ctrl.create);
router.post('/:id/return', ctrl.return);
router.get('/mine', ctrl.myAssignments);
router.get('/asset/:assetId', ctrl.history);

module.exports = router;
