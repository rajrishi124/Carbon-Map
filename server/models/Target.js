const mongoose = require('mongoose');

const targetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    weeklyTarget: {
      type: Number,
      required: true,
      default: 38.5,
      min: [1, 'Target must be at least 1 kg'],
      max: [50000, 'Target cannot exceed 50000 kg'],
    },
    dailyTarget: {
      type: Number,
      required: true,
      default: 5.5,
      min: [0.1, 'Daily target must be at least 0.1 kg'],
      max: [10000, 'Daily target cannot exceed 10000 kg'],
    },
    monthlyTarget: {
      type: Number,
      default: 165,
      min: [1, 'Monthly target must be at least 1 kg'],
      max: [200000, 'Monthly target cannot exceed 200000 kg'],
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
);

module.exports = mongoose.model('Target', targetSchema);
