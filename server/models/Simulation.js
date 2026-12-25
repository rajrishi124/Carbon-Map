const mongoose = require('mongoose');

const simulationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, default: '', maxlength: 400 },
    baseline: {
      monthlyTotalKg: { type: Number, required: true },
      transportKg: { type: Number, default: 0 },
      electricityKg: { type: Number, default: 0 },
      foodKg: { type: Number, default: 0 },
      lifestyleKg: { type: Number, default: 0 },
      wasteKg: { type: Number, default: 0 },
      source: { type: String, enum: ['actual', 'manual'], default: 'actual' },
    },
    adjustments: { type: mongoose.Schema.Types.Mixed, default: {} },
    results: {
      projectedMonthlyKg: Number,
      monthlyReductionKg: Number,
      annualReductionKg: Number,
      percentImprovement: Number,
      estimatedMonthlySavingsUsd: Number,
      estimatedAnnualSavingsUsd: Number,
      implementationCostUsd: Number,
      paybackMonths: Number,
      breakdown: { type: [mongoose.Schema.Types.Mixed], default: [] },
    },
    assumptions: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Simulation', simulationSchema);

