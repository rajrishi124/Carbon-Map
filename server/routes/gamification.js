const express = require('express');
const router = express.Router();
const UserGamification = require('../models/UserGamification');
const Activity = require('../models/Activity');
const Goal = require('../models/Goal');
const Notification = require('../models/Notification');
const { getOwnerFilter } = require('../middleware/auth');
const {
  BADGE_CATALOG,
  CHALLENGE_CATALOG,
  TREE_SPECIES,
  computeActivityStats,
  computeLevelFromXp,
  evaluateGamificationState,
} = require('../services/gamificationService');

async function getOrCreateProfile(req) {
  const scopeKey = req.user?.id ? String(req.user.id) : 'guest';
  let doc = await UserGamification.findOne({ scopeKey });
  if (!doc) {
    doc = await UserGamification.create({
      userId: req.user?.id || null,
      scopeKey,
      displayName: req.user?.email ? req.user.email.split('@')[0] : 'Eco Explorer',
      virtualTrees: [
        {
          treeId: 'starter-neem',
          species: 'Neem Sapling',
          stage: 'sapling',
          reason: 'Starter symbolic tree for opening CarbonMap',
        },
      ],
    });
  }
  return doc;
}

router.get('/', async (req, res, next) => {
  try {
    const ownerFilter = getOwnerFilter(req);
    const [doc, activities, activeGoals] = await Promise.all([
      getOrCreateProfile(req),
      Activity.find(ownerFilter),
      Goal.countDocuments({ ...ownerFilter, status: 'active' }),
    ]);
    const stats = computeActivityStats(activities, activeGoals);
    res.json({ success: true, data: evaluateGamificationState(doc, stats) });
  } catch (err) {
    next(err);
  }
});

router.post('/claim-badge', async (req, res, next) => {
  try {
    const { badgeId } = req.body;
    const badge = BADGE_CATALOG.find((b) => b.id === badgeId);
    if (!badge) return res.status(404).json({ success: false, message: 'Badge not found.' });

    const ownerFilter = getOwnerFilter(req);
    const [doc, activities, activeGoals] = await Promise.all([
      getOrCreateProfile(req),
      Activity.find(ownerFilter),
      Goal.countDocuments({ ...ownerFilter, status: 'active' }),
    ]);

    const stats = computeActivityStats(activities, activeGoals);
    if (!badge.rule(stats)) {
      return res.status(400).json({ success: false, message: 'Badge requirements have not been met yet.' });
    }
    if (doc.claimedBadges.some((b) => b.badgeId === badgeId)) {
      return res.status(409).json({ success: false, message: 'Badge reward already claimed.' });
    }

    doc.claimedBadges.push({ badgeId: badge.id, title: badge.title, xpAwarded: badge.xp });
    doc.xp = (doc.xp || 0) + badge.xp;
    doc.level = computeLevelFromXp(doc.xp);
    await doc.save();

    await Notification.create({
      userId: doc.userId || null,
      dedupeKey: `badge:${doc.scopeKey}:${badge.id}`,
      type: 'achievement_unlocked',
      title: `Achievement unlocked: ${badge.title}`,
      message: `You earned +${badge.xp} XP for "${badge.description}"`,
      severity: 'success',
      actionUrl: '/challenges',
    });

    res.json({ success: true, data: evaluateGamificationState(doc, stats) });
  } catch (err) {
    next(err);
  }
});

router.post('/claim-challenge', async (req, res, next) => {
  try {
    const { challengeId } = req.body;
    const challenge = CHALLENGE_CATALOG.find((c) => c.id === challengeId);
    if (!challenge) return res.status(404).json({ success: false, message: 'Challenge not found.' });

    const ownerFilter = getOwnerFilter(req);
    const [doc, activities, activeGoals] = await Promise.all([
      getOrCreateProfile(req),
      Activity.find(ownerFilter),
      Goal.countDocuments({ ...ownerFilter, status: 'active' }),
    ]);

    const stats = computeActivityStats(activities, activeGoals);
    if ((stats[challenge.metric] || 0) < challenge.target) {
      return res.status(400).json({ success: false, message: 'Challenge not completed yet.' });
    }
    if (doc.claimedChallenges.some((c) => c.challengeId === challengeId)) {
      return res.status(409).json({ success: false, message: 'Challenge reward already claimed.' });
    }

    doc.claimedChallenges.push({ challengeId: challenge.id, title: challenge.title, xpAwarded: challenge.xp });
    doc.xp = (doc.xp || 0) + challenge.xp;
    doc.level = computeLevelFromXp(doc.xp);
    await doc.save();

    await Notification.create({
      userId: doc.userId || null,
      dedupeKey: `challenge:${doc.scopeKey}:${challenge.id}`,
      type: 'challenge_complete',
      title: `Challenge completed: ${challenge.title}`,
      message: `Claimed +${challenge.xp} XP! Visit your Virtual Forest to grow a symbolic tree.`,
      severity: 'success',
      actionUrl: '/challenges',
    });

    res.json({ success: true, data: evaluateGamificationState(doc, stats) });
  } catch (err) {
    next(err);
  }
});

router.post('/plant-virtual-tree', async (req, res, next) => {
  try {
    const { speciesId } = req.body;
    const spec = TREE_SPECIES.find((t) => t.id === speciesId);
    if (!spec) return res.status(404).json({ success: false, message: 'Tree species not found.' });

    const ownerFilter = getOwnerFilter(req);
    const [doc, activities, activeGoals] = await Promise.all([
      getOrCreateProfile(req),
      Activity.find(ownerFilter),
      Goal.countDocuments({ ...ownerFilter, status: 'active' }),
    ]);

    if ((doc.xp || 0) < spec.minXp) {
      return res.status(400).json({ success: false, message: `Requires at least ${spec.minXp} XP to unlock this symbolic species.` });
    }
    const maxTrees = Math.floor((doc.xp || 0) / 50) + 1;
    if ((doc.virtualTrees || []).length >= maxTrees) {
      return res.status(400).json({ success: false, message: 'Earn 50 more XP to grow another symbolic tree.' });
    }

    doc.virtualTrees.push({
      treeId: `tree_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      species: spec.species,
      stage: 'mature',
      reason: `Unlocked symbolically at ${doc.xp} XP`,
    });
    await doc.save();

    const stats = computeActivityStats(activities, activeGoals);
    res.json({ success: true, data: evaluateGamificationState(doc, stats) });
  } catch (err) {
    next(err);
  }
});

router.put('/preferences', async (req, res, next) => {
  try {
    const doc = await getOrCreateProfile(req);
    if (req.body.optInLeaderboard !== undefined) doc.optInLeaderboard = Boolean(req.body.optInLeaderboard);
    if (req.body.displayName) doc.displayName = String(req.body.displayName).trim().slice(0, 40);
    await doc.save();
    res.json({ success: true, data: { optInLeaderboard: doc.optInLeaderboard, displayName: doc.displayName } });
  } catch (err) {
    next(err);
  }
});

router.get('/leaderboard', async (req, res, next) => {
  try {
    const participants = await UserGamification.find({ optInLeaderboard: true })
      .sort({ xp: -1 })
      .limit(20)
      .select('displayName xp level virtualTrees updatedAt');

    const ranked = participants.map((p, idx) => ({
      rank: idx + 1,
      displayName: p.displayName || 'Anonymous Eco User',
      xp: p.xp || 0,
      level: p.level || 1,
      treesCount: (p.virtualTrees || []).length,
    }));

    res.json({
      success: true,
      note: 'Leaderboard only displays users who explicitly opted in.',
      data: ranked,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

