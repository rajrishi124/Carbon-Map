const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Activity type is required'],
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      enum: ['Transport', 'Electricity', 'Food', 'Lifestyle', 'Waste'],
      default: 'Transport',
      index: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.0001, 'Quantity must be greater than 0'],
    },
    unit: {
      type: String,
      required: true,
    },
    inputQuantity: {
      type: Number,
      default: null,
    },
    inputUnit: {
      type: String,
      default: null,
    },
    emissionFactor: {
      type: Number,
      required: true,
    },
    factorId: {
      type: String,
      default: null,
    },
    factorVersion: {
      type: String,
      default: '1.0.0',
    },
    region: {
      type: String,
      default: 'GLOBAL',
    },
    factorStatus: {
      type: String,
      enum: ['legacy-baseline', 'reference-estimate', 'verified-user'],
      default: 'legacy-baseline',
    },
    co2: {
      type: Number,
      required: true,
      min: [0, 'CO₂ cannot be negative'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurrence: {
      type: String,
      enum: ['none', 'daily', 'weekdays', 'weekly', 'monthly'],
      default: 'none',
    },
    source: {
      type: String,
      enum: ['manual', 'route_planner', 'receipt_scanner', 'demo', 'offline_sync'],
      default: 'manual',
    },
    clientSyncId: {
      type: String,
      default: null,
      sparse: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

activitySchema.index({ date: -1 });
activitySchema.index({ type: 1 });
activitySchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('Activity', activitySchema);
