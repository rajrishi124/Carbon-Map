const mongoose = require('mongoose');

const savedRouteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    source: { type: String, required: true, trim: true, maxlength: 160 },
    destination: { type: String, required: true, trim: true, maxlength: 160 },
    distanceKm: { type: Number, required: true, min: 0.1, max: 20000 },
    mode: { type: String, required: true },
    fuelType: { type: String, default: 'petrol' },
    passengers: { type: Number, default: 1, min: 1, max: 100 },
    frequencyPerWeek: { type: Number, default: 5, min: 1, max: 50 },
    isRecurring: { type: Boolean, default: false },
    co2PerTripKg: { type: Number, required: true },
    co2SavedVsCarKg: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SavedRoute', savedRouteSchema);

