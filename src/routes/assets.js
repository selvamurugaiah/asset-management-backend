const router = require('express').Router();
const ctrl = require('../controllers/assetController');
const upload = require('../middleware/upload');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.get('/', ctrl.list);
router.get('/code/:code', ctrl.getByCode);
router.get('/:id', ctrl.get);
router.post('/', requireRole('admin', 'manager'), upload.array('photos', 5), ctrl.create);
router.patch('/:id', requireRole('admin', 'manager'), ctrl.update);
router.delete('/:id', requireRole('admin'), ctrl.remove);

module.exports = router;
