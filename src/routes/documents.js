const router = require('express').Router();
const ctrl = require('../controllers/documentController');
const upload = require('../middleware/uploadDoc');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.get('/asset/:assetId', ctrl.list);
router.post('/asset/:assetId/upload', requireRole('admin', 'manager'), upload.single('file'), ctrl.upload);
router.post('/asset/:assetId/chat', ctrl.chatAbout);
router.delete('/:id', requireRole('admin', 'manager'), ctrl.remove);

module.exports = router;
