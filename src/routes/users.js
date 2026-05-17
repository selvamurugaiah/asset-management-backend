const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const User = require('../models/User');

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const items = await User.find({ active: true }).populate('department').sort('name');
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.post('/', requireRole('admin'), async (req, res, next) => {
  try {
    const { name, email, password, role, department, employeeId } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ error: 'Email already used' });
    const user = new User({ name, email, role, department: department || undefined, employeeId });
    await user.setPassword(password);
    await user.save();
    res.status(201).json({ user });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
