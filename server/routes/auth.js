const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const User = require('../models/User');
const Activity = require('../models/Activity');
const Goal = require('../models/Goal');
const Simulation = require('../models/Simulation');
const SavedLocation = require('../models/SavedLocation');
const SavedRoute = require('../models/SavedRoute');
const Notification = require('../models/Notification');
const Recommendation = require('../models/Recommendation');
const Target = require('../models/Target');
const { hashPassword, verifyPassword, signToken, requireAuth } = require('../middleware/auth');

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl || '',
    onboardingCompleted: Boolean(user.onboardingCompleted),
    preferences: user.preferences,
    createdAt: user.createdAt,
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const { hash, salt } = hashPassword(password);
    const user = await User.create({
      name: String(name).trim().slice(0, 100),
      email: cleanEmail,
      passwordHash: hash,
      passwordSalt: salt,
    });

    const token = signToken({ userId: String(user._id), email: user.email });
    res.status(201).json({ success: true, token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    const token = signToken({ userId: String(user._id), email: user.email });
    res.json({ success: true, token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  res.json({ success: true, message: 'Signed out successfully.' });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const { name, avatarUrl, onboardingCompleted, preferences } = req.body;
    if (name !== undefined) user.name = String(name).trim().slice(0, 100);
    if (avatarUrl !== undefined) user.avatarUrl = String(avatarUrl).trim().slice(0, 400);
    if (onboardingCompleted !== undefined) user.onboardingCompleted = Boolean(onboardingCompleted);
    if (preferences && typeof preferences === 'object') {
      const allowedPrefs = [
        'location', 'region', 'currency', 'distanceUnit', 'weightUnit', 'theme',
        'budgetThresholds', 'emailNotifications', 'browserNotifications',
        'notificationFrequency', 'shareLocationPublicly', 'optInLeaderboard', 'consentExternalAi',
      ];
      for (const k of allowedPrefs) {
        if (preferences[k] !== undefined) user.preferences[k] = preferences[k];
      }
    }
    await user.save();
    res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-request', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });
    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    // Always return generic success message to avoid account enumeration
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account matches that email, a password reset code has been generated.',
      });
    }
    const rawToken = crypto.randomBytes(12).toString('hex');
    user.resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    res.json({
      success: true,
      message: 'Password reset token generated (external email sending is disabled in dev mode).',
      ...(process.env.NODE_ENV !== 'production' && { devResetToken: rawToken }),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset', async (req, res, next) => {
  try {
    const { email, token, newPassword } = req.body;
    if (!email || !token || !newPassword || String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Email, reset token, and a new password (min 8 chars) are required.',
      });
    }
    const tokenHash = crypto.createHash('sha256').update(String(token).trim()).digest('hex');
    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
      resetTokenHash: tokenHash,
      resetTokenExpires: { $gt: new Date() },
    });
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
    }
    const { hash, salt } = hashPassword(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    user.resetTokenHash = null;
    user.resetTokenExpires = null;
    await user.save();
    res.json({ success: true, message: 'Password updated successfully. You may now sign in.' });
  } catch (err) {
    next(err);
  }
});

router.get('/export', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [user, activities, goals, simulations, locations, routes, notifications, recommendations, target] = await Promise.all([
      User.findById(userId),
      Activity.find({ userId }),
      Goal.find({ userId }),
      Simulation.find({ userId }),
      SavedLocation.find({ userId }),
      SavedRoute.find({ userId }),
      Notification.find({ userId }),
      Recommendation.find({ userId }),
      Target.findOne({ userId }),
    ]);
    res.json({
      success: true,
      exportedAt: new Date().toISOString(),
      data: {
        user: user ? sanitizeUser(user) : null,
        target,
        activities,
        goals,
        simulations,
        locations,
        routes,
        notifications,
        recommendations,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/account', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    await Promise.all([
      Activity.deleteMany({ userId }),
      Goal.deleteMany({ userId }),
      Simulation.deleteMany({ userId }),
      SavedLocation.deleteMany({ userId }),
      SavedRoute.deleteMany({ userId }),
      Notification.deleteMany({ userId }),
      Recommendation.deleteMany({ userId }),
      Target.deleteMany({ userId }),
      User.findByIdAndDelete(userId),
    ]);
    res.json({ success: true, message: 'Account and all associated data permanently deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

