const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const Department = require('../models/Department');

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const items = await Department.find().sort('name');
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.post('/', requireRole('admin'), async (req, res, next) => {
  try {
    const department = await Department.create(req.body);
    res.status(201).json({ department });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', requireRole('admin'), async (req, res, next) => {
  try {
    await Department.findByIdAndDelete(req.params.id);
    res.json({ message: 'Department deleted' });
  } catch (e) {
    next(e);
  }
});

router.put('/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const department = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ department });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
