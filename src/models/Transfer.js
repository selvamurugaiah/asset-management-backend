const mongoose = require('mongoose');

const STATUS = ['pending', 'approved', 'rejected', 'completed', 'cancelled'];

const TransferSchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true },
    fromDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    toDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: STATUS, default: 'pending' },
    reason: { type: String },
    approvedAt: { type: Date },
    completedAt: { type: Date },
    acknowledgedAt: { type: Date },
  },
  { timestamps: true }
);

const Transfer = mongoose.model('Transfer', TransferSchema);
Transfer.STATUS = STATUS;
module.exports = Transfer;
