const mongoose = require('mongoose');

const SEVERITY = ['low', 'medium', 'high', 'critical'];
const STATUS = ['open', 'in_progress', 'resolved', 'closed'];

const IncidentSchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true, index: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String, required: true },
    severity: { type: String, enum: SEVERITY, default: 'medium' },
    status: { type: String, enum: STATUS, default: 'open' },
    photos: [{ type: String }],
    resolution: { type: String },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

const Incident = mongoose.model('Incident', IncidentSchema);
Incident.SEVERITY = SEVERITY;
Incident.STATUS = STATUS;
module.exports = Incident;
