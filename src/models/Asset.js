const mongoose = require('mongoose');

const CONDITIONS = ['new', 'good', 'fair', 'damaged', 'retired'];
const STATUSES = ['available', 'in_use', 'under_maintenance', 'lost', 'retired'];

const AssetSchema = new mongoose.Schema(
  {
    assetCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    serialNumber: { type: String, trim: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    location: { type: String, trim: true },
    purchaseDate: { type: Date },
    value: { type: Number, default: 0 },
    condition: { type: String, enum: CONDITIONS, default: 'new' },
    status: { type: String, enum: STATUSES, default: 'available' },
    warrantyExpiry: { type: Date },
    photos: [{ type: String }],
    qrCodePath: { type: String },
    currentHolder: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    notes: { type: String },
  },
  { timestamps: true }
);

AssetSchema.index({ name: 'text', category: 'text', location: 'text' });

const Asset = mongoose.model('Asset', AssetSchema);
Asset.CONDITIONS = CONDITIONS;
Asset.STATUSES = STATUSES;
module.exports = Asset;
