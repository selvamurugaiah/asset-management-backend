const Notification = require('../models/Notification');

exports.list = async (req, res, next) => {
  try {
    const { unread, limit = 50 } = req.query;
    const filter = { user: req.user._id };
    if (unread === 'true') filter.read = false;
    const items = await Notification.find(filter)
      .populate('actor', 'name')
      .sort({ createdAt: -1 })
      .limit(Number(limit));
    const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false });
    res.json({ items, unreadCount });
  } catch (e) {
    next(e);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    const n = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { read: true },
      { new: true }
    );
    if (!n) return res.status(404).json({ error: 'Not found' });
    res.json({ notification: n });
  } catch (e) {
    next(e);
  }
};

exports.markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};
