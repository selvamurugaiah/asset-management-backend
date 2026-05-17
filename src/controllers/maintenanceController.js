const Schedule = require('../models/MaintenanceSchedule');

exports.create = async (req, res, next) => {
  try {
    const schedule = await Schedule.create(req.body);
    res.status(201).json({ schedule });
  } catch (e) {
    next(e);
  }
};

exports.list = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.due === 'soon') {
      filter.nextDueAt = { $lte: new Date(Date.now() + 14 * 86400000) };
    }
    const items = await Schedule.find(filter).populate('asset').sort({ nextDueAt: 1 });
    res.json({ items });
  } catch (e) {
    next(e);
  }
};

exports.complete = async (req, res, next) => {
  try {
    const s = await Schedule.findById(req.params.id);
    if (!s) return res.status(404).json({ error: 'Not found' });
    s.lastCompletedAt = new Date();
    if (s.intervalDays) {
      s.nextDueAt = new Date(Date.now() + s.intervalDays * 86400000);
    }
    s.notifiedAt = null;
    await s.save();
    res.json({ schedule: s });
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await Schedule.findByIdAndDelete(req.params.id);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};
