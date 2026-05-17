const Incident = require('../models/Incident');
const Asset = require('../models/Asset');
const notify = require('../services/notify');

exports.create = async (req, res, next) => {
  try {
    const photos = (req.files || []).map((f) => `/uploads/${f.filename}`);
    const incident = await Incident.create({
      ...req.body,
      reportedBy: req.user._id,
      photos,
    });
    const asset = await Asset.findById(incident.asset);
    if (['high', 'critical'].includes(incident.severity) && asset) {
      asset.status = 'under_maintenance';
      asset.condition = 'damaged';
      await asset.save();
    }
    await notify.notifyAdmins({
      type: 'incident',
      title: `${String(incident.severity).toUpperCase()} incident on ${asset?.assetCode || 'asset'}`,
      body: incident.description.slice(0, 200),
      link: `/assets/${incident.asset}`,
      actor: req.user._id,
      refType: 'Incident',
      refId: incident._id,
      sendEmail: ['high', 'critical'].includes(incident.severity),
    });
    res.status(201).json({ incident });
  } catch (e) {
    next(e);
  }
};

exports.list = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.asset) filter.asset = req.query.asset;
    if (req.query.severity) filter.severity = req.query.severity;
    const items = await Incident.find(filter)
      .populate('asset reportedBy')
      .sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) {
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.status === 'resolved') updates.resolvedAt = new Date();
    const incident = await Incident.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!incident) return res.status(404).json({ error: 'Not found' });
    if (incident.status === 'resolved') {
      const asset = await Asset.findById(incident.asset);
      if (asset && asset.status === 'under_maintenance') {
        asset.status = 'available';
        await asset.save();
      }
      await notify.dispatch({
        users: incident.reportedBy,
        type: 'incident',
        title: 'Incident resolved',
        body: `${incident.description.slice(0, 100)}…`,
        link: `/assets/${incident.asset}`,
        actor: req.user._id,
        refType: 'Incident',
        refId: incident._id,
      });
    }
    res.json({ incident });
  } catch (e) {
    next(e);
  }
};
