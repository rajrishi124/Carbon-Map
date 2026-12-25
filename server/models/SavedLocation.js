const mongoose = require('mongoose');

const savedLocationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      enum: ['Personal', 'EV Charging', 'Recycling', 'Green Space', 'Public Transit', 'Bike Lane', 'Air Quality', 'Renewable', 'Industrial'],
      default: 'Personal',
    },
    dataKind: {
      type: String,
      enum: ['personal', 'regional', 'industrial', 'air_quality', 'estimated'],
      default: 'personal',
    },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    emissionKg: { type: Number, default: 0, min: 0 },
    aqi: { type: Number, default: null, min: 0, max: 500 },
    notes: { type: String, trim: true, default: '', maxlength: 300 },
    dataSource: { type: String, default: 'User entry (private)' },
    isPrivate: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SavedLocation', savedLocationSchema);

