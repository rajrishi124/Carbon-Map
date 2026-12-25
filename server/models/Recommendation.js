const mongoose = require('mongoose');

const recommendationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    key: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    explanation: { type: String, required: true },
    category: { type: String, default: 'General' },
    estimatedCo2ReductionKg: { type: Number, default: 0 },
    estimatedFinancialSavingsUsd: { type: Number, default: 0 },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' },
    implementationCostUsd: { type: Number, default: 0 },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    suggestedCompletionDate: { type: Date, default: null },
    status: { type: String, enum: ['suggested', 'saved', 'completed', 'dismissed'], default: 'suggested' },
    source: { type: String, enum: ['rule-based', 'ai-assisted'], default: 'rule-based' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Recommendation', recommendationSchema);

