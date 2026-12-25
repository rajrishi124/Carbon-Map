const mongoose = require('mongoose');

const reportRecordSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    title: { type: String, required: true, trim: true },
    period: { type: String, enum: ['weekly', 'monthly', 'annual', 'custom'], default: 'monthly' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    category: { type: String, default: 'All' },
    format: { type: String, enum: ['preview', 'csv', 'pdf'], default: 'preview' },
    totalCo2Kg: { type: Number, default: 0 },
    activitiesCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ReportRecord', reportRecordSchema);

