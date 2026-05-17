const Asset = require('../models/Asset');
const qr = require('../utils/qrGenerator');

exports.create = async (req, res, next) => {
  try {
    const photos = (req.files || []).map((f) => `/uploads/${f.filename}`);
    const body = { ...req.body };
    if (body.assetCode) body.assetCode = body.assetCode.toUpperCase();
    if (body.value) body.value = Number(body.value);
    if (body.department === '') delete body.department;
    const asset = await Asset.create({ ...body, photos });
    asset.qrCodePath = await qr.generate(asset.assetCode);
    await asset.save();
    res.status(201).json({ asset });
  } catch (e) {
    next(e);
  }
};

exports.list = async (req, res, next) => {
  try {
    const { q, department, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (q) filter.$text = { $search: q };
    if (department) filter.department = department;
    if (status) filter.status = status;
    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Asset.find(filter)
        .populate('department currentHolder')
        .skip(skip)
        .limit(Number(limit))
        .sort({ createdAt: -1 }),
      Asset.countDocuments(filter),
    ]);
    res.json({ items, total, page: Number(page), limit: Number(limit) });
  } catch (e) {
    next(e);
  }
};

exports.get = async (req, res, next) => {
  try {
    const asset = await Asset.findById(req.params.id).populate('department currentHolder');
    if (!asset) return res.status(404).json({ error: 'Not found' });
    res.json({ asset });
  } catch (e) {
    next(e);
  }
};

exports.getByCode = async (req, res, next) => {
  try {
    const asset = await Asset.findOne({ assetCode: req.params.code.toUpperCase() })
      .populate('department currentHolder');
    if (!asset) return res.status(404).json({ error: 'Not found' });
    res.json({ asset });
  } catch (e) {
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    const body = { ...req.body };
    if (body.department === '') body.department = null;
    const asset = await Asset.findByIdAndUpdate(req.params.id, body, { new: true })
      .populate('department currentHolder');
    if (!asset) return res.status(404).json({ error: 'Not found' });
    res.json({ asset });
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await Asset.findByIdAndDelete(req.params.id);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};
