const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    passwordSalt: { type: String, required: true },
    avatarUrl: { type: String, default: '' },
    resetTokenHash: { type: String, default: null },
    resetTokenExpires: { type: Date, default: null },
    onboardingCompleted: { type: Boolean, default: false },
    preferences: {
      location: { type: String, default: '' },
      region: { type: String, default: 'GLOBAL' },
      currency: { type: String, enum: ['INR', 'USD', 'EUR', 'GBP'], default: 'INR' },
      distanceUnit: { type: String, enum: ['km', 'mi'], default: 'km' },
      weightUnit: { type: String, enum: ['kg', 'lb'], default: 'kg' },
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
      budgetThresholds: { type: [Number], default: [50, 75, 90, 100] },
      emailNotifications: { type: Boolean, default: false },
      browserNotifications: { type: Boolean, default: false },
      notificationFrequency: { type: String, enum: ['instant', 'daily', 'weekly'], default: 'instant' },
      shareLocationPublicly: { type: Boolean, default: false },
      optInLeaderboard: { type: Boolean, default: false },
      consentExternalAi: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);

