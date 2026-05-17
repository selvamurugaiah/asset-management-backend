const mongoose = require('mongoose');

const TYPES = ['calibration', 'service', 'inspection', 'warranty'];

const MaintenanceSchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true, index: true },
    type: { type: String, enum: TYPES, required: true },
    intervalDays: { type: Number },
    nextDueAt: { type: Date, required: true, index: true },
    lastCompletedAt: { type: Date },
    notes: { type: String },
    notifiedAt: { type: Date },
  },
  { timestamps: true }
);

const MaintenanceSchedule = mongoose.model('MaintenanceSchedule', MaintenanceSchema);
MaintenanceSchedule.TYPES = TYPES;
module.exports = MaintenanceSchedule;
