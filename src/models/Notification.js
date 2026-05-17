const mongoose = require('mongoose');

const TYPES = ['incident', 'assignment', 'transfer', 'maintenance', 'overdue', 'ai', 'system'];

const NotificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: TYPES, required: true },
    title: { type: String, required: true },
    body: { type: String, default: '' },
    link: { type: String, default: '' },
    read: { type: Boolean, default: false, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    refType: { type: String },
    refId: { type: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: true }
);

NotificationSchema.index({ user: 1, read: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', NotificationSchema);
Notification.TYPES = TYPES;
module.exports = Notification;
