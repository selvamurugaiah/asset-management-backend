const mongoose = require('mongoose');

const AssetDocumentSchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true, index: true },
    filename: { type: String, required: true },
    originalName: { type: String },
    mimetype: { type: String, required: true },
    size: { type: Number, default: 0 },
    path: { type: String, required: true },
    geminiFileUri: { type: String },
    geminiFileExpiresAt: { type: Date },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AssetDocument', AssetDocumentSchema);
