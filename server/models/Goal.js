const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, default: '', maxlength: 400 },
    category: {
      type: String,
      enum: ['All', 'Transport', 'Electricity', 'Food', 'Lifestyle', 'Waste'],
      default: 'All',
    },
    period: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'annual', 'custom'],
      default: 'monthly',
    },
    limitKg: { type: Number, required: true, min: 0.1, max: 500000 },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, default: null },
    status: { type: String, enum: ['active', 'completed', 'archived'], default: 'active', index: true },
    milestones: [
      {
        label: String,
        targetPct: Number,
        reachedAt: Date,
      },
    ],
    notifyAtThresholds: { type: [Number], default: [50, 75, 90, 100] },
    notifiedThresholds: { type: [Number], default: [] },
    sourceRef: { type: String, default: 'manual' }, // manual | simulation | recommendation
  },
  { timestamps: true }
);

goalSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Goal', goalSchema);

