const fs = require('fs');
const path = require('path');
const AssetDocument = require('../models/AssetDocument');
const Asset = require('../models/Asset');
const gemini = require('../services/gemini');

const FILE_EXPIRY_HOURS = 47;

async function ensureGeminiFile(doc) {
  if (!fs.existsSync(doc.path)) throw new Error('File missing on disk');
  const expired =
    !doc.geminiFileUri ||
    !doc.geminiFileExpiresAt ||
    new Date(doc.geminiFileExpiresAt) < new Date();
  if (!expired) return doc.geminiFileUri;
  const file = await gemini.uploadFile(doc.path, doc.mimetype, doc.originalName || doc.filename);
  doc.geminiFileUri = file.uri;
  doc.geminiFileExpiresAt = new Date(Date.now() + FILE_EXPIRY_HOURS * 3600 * 1000);
  await doc.save();
  return file.uri;
}

exports.upload = async (req, res, next) => {
  try {
    const asset = await Asset.findById(req.params.assetId);
    if (!asset) return res.status(404).json({ error: 'Asset not found' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const doc = await AssetDocument.create({
      asset: asset._id,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,
      uploadedBy: req.user._id,
    });
    res.status(201).json({ document: doc });
  } catch (e) {
    next(e);
  }
};

exports.list = async (req, res, next) => {
  try {
    const items = await AssetDocument.find({ asset: req.params.assetId })
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 });
    res.json({
      items: items.map((d) => ({
        _id: d._id,
        filename: d.originalName || d.filename,
        mimetype: d.mimetype,
        size: d.size,
        uploadedBy: d.uploadedBy,
        createdAt: d.createdAt,
        downloadUrl: `/uploads/docs/${d.filename}`,
      })),
    });
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const doc = await AssetDocument.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Not found' });
    try {
      fs.unlinkSync(doc.path);
    } catch {}
    if (doc.geminiFileUri) {
      const name = doc.geminiFileUri.split('/').pop();
      gemini.deleteFile(`files/${name}`).catch(() => {});
    }
    await AssetDocument.findByIdAndDelete(req.params.id);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};

exports.chatAbout = async (req, res, next) => {
  try {
    const asset = await Asset.findById(req.params.assetId).populate('department currentHolder');
    if (!asset) return res.status(404).json({ error: 'Asset not found' });
    const { history = [], message } = req.body;
    if (!message) return res.status(400).json({ error: 'Missing message' });

    const docs = await AssetDocument.find({ asset: asset._id });
    const fileParts = [];
    let usedDocs = [];
    for (const doc of docs) {
      try {
        const uri = await ensureGeminiFile(doc);
        fileParts.push({ fileData: { mimeType: doc.mimetype, fileUri: uri } });
        usedDocs.push(doc.originalName || doc.filename);
      } catch (err) {
        console.error('[knowledge-hub] file failed:', doc.filename, err.message);
      }
    }

    const sys = `You are a domain expert assistant for asset ${asset.assetCode} (${asset.name}).
You have access to the asset's manuals, SOPs, and reference documents (attached as files).
Use them to answer questions about operation, maintenance, calibration, troubleshooting, and safety.
Be precise. Cite specific sections when possible. Be concise (3-6 sentences unless a procedure is requested).
If the documents don't cover the question, say so honestly and offer general guidance.

Asset metadata:
- Code: ${asset.assetCode}
- Name: ${asset.name}
- Category: ${asset.category}
- Status: ${asset.status}
- Condition: ${asset.condition}
- Department: ${asset.department?.name || 'unassigned'}
- Location: ${asset.location || 'unknown'}
- Current holder: ${asset.currentHolder?.name || 'available'}`;

    const reply = await gemini.chatWithFiles(history, message, sys, fileParts);
    res.json({ reply, usedDocuments: usedDocs });
  } catch (e) {
    next(e);
  }
};
