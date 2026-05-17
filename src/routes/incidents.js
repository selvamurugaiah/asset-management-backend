const router = require('express').Router();
const ctrl = require('../controllers/incidentController');
const upload = require('../middleware/upload');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.get('/', ctrl.list);
router.post('/', upload.array('photos', 5), ctrl.create);
router.patch('/:id', requireRole('admin', 'manager'), ctrl.update);

module.exports = router;
