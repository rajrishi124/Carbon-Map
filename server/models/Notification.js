const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    dedupeKey: { type: String, default: null, index: true },
    type: {
      type: String,
      enum: ['budget_warning', 'goal_reminder', 'challenge_complete', 'achievement_unlocked', 'weekly_summary', 'monthly_report', 'emission_spike', 'recommendation'],
      default: 'recommendation',
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, maxlength: 500 },
    severity: { type: String, enum: ['info', 'success', 'warning', 'danger'], default: 'info' },
    read: { type: Boolean, default: false, index: true },
    actionUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);

