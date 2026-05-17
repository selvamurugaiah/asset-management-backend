const Transfer = require('../models/Transfer');
const Asset = require('../models/Asset');
const notify = require('../services/notify');

exports.create = async (req, res, next) => {
  try {
    const asset = await Asset.findById(req.body.asset);
    if (!asset) return res.status(404).json({ error: 'Asset not found' });
    const transfer = await Transfer.create({
      asset: asset._id,
      fromDepartment: asset.department,
      toDepartment: req.body.toDepartment,
      reason: req.body.reason,
      requestedBy: req.user._id,
    });
    await notify.notifyDeptManagers(req.body.toDepartment, {
      type: 'transfer',
      title: `Transfer request: ${asset.assetCode}`,
      body: req.body.reason || 'Awaiting approval',
      link: `/transfers`,
      actor: req.user._id,
      refType: 'Transfer',
      refId: transfer._id,
    });
    res.status(201).json({ transfer });
  } catch (e) {
    next(e);
  }
};

exports.list = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const items = await Transfer.find(filter)
      .populate('asset fromDepartment toDepartment requestedBy approvedBy')
      .sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) {
    next(e);
  }
};

exports.approve = async (req, res, next) => {
  try {
    const t = await Transfer.findById(req.params.id);
    if (!t || t.status !== 'pending') return res.status(409).json({ error: 'Invalid state' });
    t.status = 'approved';
    t.approvedBy = req.user._id;
    t.approvedAt = new Date();
    await t.save();
    await notify.dispatch({
      users: t.requestedBy,
      type: 'transfer',
      title: 'Transfer approved',
      body: `Your transfer request was approved.`,
      link: `/transfers`,
      actor: req.user._id,
      refType: 'Transfer',
      refId: t._id,
    });
    res.json({ transfer: t });
  } catch (e) {
    next(e);
  }
};

exports.reject = async (req, res, next) => {
  try {
    const t = await Transfer.findById(req.params.id);
    if (!t || t.status !== 'pending') return res.status(409).json({ error: 'Invalid state' });
    t.status = 'rejected';
    t.approvedBy = req.user._id;
    await t.save();
    await notify.dispatch({
      users: t.requestedBy,
      type: 'transfer',
      title: 'Transfer rejected',
      body: `Your transfer request was rejected.`,
      link: `/transfers`,
      actor: req.user._id,
      refType: 'Transfer',
      refId: t._id,
    });
    res.json({ transfer: t });
  } catch (e) {
    next(e);
  }
};

exports.complete = async (req, res, next) => {
  try {
    const t = await Transfer.findById(req.params.id);
    if (!t || t.status !== 'approved') return res.status(409).json({ error: 'Must be approved first' });
    t.status = 'completed';
    t.completedAt = new Date();
    t.acknowledgedAt = new Date();
    await t.save();
    const asset = await Asset.findById(t.asset);
    if (asset) {
      asset.department = t.toDepartment;
      await asset.save();
    }
    await notify.dispatch({
      users: t.requestedBy,
      type: 'transfer',
      title: 'Transfer completed',
      body: `${asset?.assetCode || 'Asset'} moved to its new department.`,
      link: `/assets/${t.asset}`,
      actor: req.user._id,
      refType: 'Transfer',
      refId: t._id,
    });
    res.json({ transfer: t });
  } catch (e) {
    next(e);
  }
};
