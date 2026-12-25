const mongoose = require('mongoose');

const userGamificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, unique: true, sparse: true },
    scopeKey: { type: String, required: true, unique: true }, // 'guest' or userId string
    displayName: { type: String, default: 'Eco Explorer' },
    optInLeaderboard: { type: Boolean, default: false },
    xp: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1 },
    streakDays: { type: Number, default: 0, min: 0 },
    lastActiveDate: { type: String, default: null }, // YYYY-MM-DD
    claimedBadges: [
      {
        badgeId: String,
        title: String,
        xpAwarded: Number,
        claimedAt: { type: Date, default: Date.now },
      },
    ],
    claimedChallenges: [
      {
        challengeId: String,
        title: String,
        xpAwarded: Number,
        claimedAt: { type: Date, default: Date.now },
      },
    ],
    virtualTrees: [
      {
        treeId: String,
        species: String,
        stage: { type: String, default: 'sprout' },
        reason: String,
        unlockedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('UserGamification', userGamificationSchema);

