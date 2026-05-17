const Assignment = require('../models/Assignment');
const Asset = require('../models/Asset');
const notify = require('../services/notify');

exports.create = async (req, res, next) => {
  try {
    const { asset, assignedTo, dueReturnAt, notes } = req.body;
    const assetDoc = await Asset.findById(asset);
    if (!assetDoc) return res.status(404).json({ error: 'Asset not found' });
    if (assetDoc.status !== 'available') {
      return res.status(409).json({ error: `Asset is ${assetDoc.status}` });
    }
    const assignment = await Assignment.create({
      asset,
      assignedTo,
      assignedBy: req.user._id,
      dueReturnAt: dueReturnAt || undefined,
      notes,
    });
    assetDoc.currentHolder = assignedTo;
    assetDoc.status = 'in_use';
    await assetDoc.save();
    await notify.dispatch({
      users: assignedTo,
      type: 'assignment',
      title: `Asset assigned: ${assetDoc.assetCode} — ${assetDoc.name}`,
      body: dueReturnAt ? `Please return by ${new Date(dueReturnAt).toDateString()}` : 'No return date set',
      link: `/assets/${assetDoc._id}`,
      actor: req.user._id,
      refType: 'Assignment',
      refId: assignment._id,
    });
    res.status(201).json({ assignment });
  } catch (e) {
    next(e);
  }
};

exports.return = async (req, res, next) => {
  try {
    const a = await Assignment.findById(req.params.id);
    if (!a) return res.status(404).json({ error: 'Not found' });
    if (a.returnedAt) return res.status(409).json({ error: 'Already returned' });
    a.returnedAt = new Date();
    a.returnCondition = req.body.returnCondition;
    await a.save();
    const asset = await Asset.findById(a.asset);
    if (asset) {
      asset.currentHolder = null;
      asset.status = 'available';
      if (req.body.returnCondition) asset.condition = req.body.returnCondition;
      await asset.save();
    }
    await notify.notifyAdmins({
      type: 'assignment',
      title: `Asset returned: ${asset?.assetCode || ''}`,
      body: `Condition: ${req.body.returnCondition || 'unspecified'}`,
      link: `/assets/${a.asset}`,
      actor: req.user._id,
      refType: 'Assignment',
      refId: a._id,
    });
    res.json({ assignment: a });
  } catch (e) {
    next(e);
  }
};

exports.history = async (req, res, next) => {
  try {
    const items = await Assignment.find({ asset: req.params.assetId })
      .populate('assignedTo assignedBy')
      .sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) {
    next(e);
  }
};

exports.myAssignments = async (req, res, next) => {
  try {
    const filter = { assignedTo: req.user._id };
    if (req.query.active === 'true') filter.returnedAt = null;
    const items = await Assignment.find(filter)
      .populate({ path: 'asset', populate: { path: 'department' } })
      .sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) {
    next(e);
  }
};
