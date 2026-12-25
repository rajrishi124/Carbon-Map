const express = require('express');
const router = express.Router();
const Recommendation = require('../models/Recommendation');
const Goal = require('../models/Goal');
const { getOwnerFilter } = require('../middleware/auth');
const { getAdvancedAnalytics } = require('../services/analyticsService');
const { generateRuleBasedRecommendations } = require('../services/advisorService');

router.get('/recommendations', async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const ownerFilter = getOwnerFilter(req);
    const analytics = await getAdvancedAnalytics({ userId, period: '30d' });
    const generated = generateRuleBasedRecommendations(analytics);

    // Upsert non-destructively so saved/completed statuses are preserved
    for (const item of generated) {
      const existing = await Recommendation.findOne({ ...ownerFilter, key: item.key });
      if (!existing) {
        await Recommendation.create({ ...item, userId });
      }
    }

    const all = await Recommendation.find(ownerFilter).sort({ status: 1, priority: 1, createdAt: -1 });
    res.json({ success: true, engine: 'Rule-based Carbon Advisor (Offline Ready)', data: all });
  } catch (err) {
    next(err);
  }
});

router.put('/recommendations/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['suggested', 'saved', 'completed', 'dismissed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }
    const rec = await Recommendation.findOneAndUpdate(
      { _id: req.params.id, ...getOwnerFilter(req) },
      { status },
      { new: true }
    );
    if (!rec) return res.status(404).json({ success: false, message: 'Recommendation not found.' });
    res.json({ success: true, data: rec });
  } catch (err) {
    next(err);
  }
});

router.post('/recommendations/:id/to-goal', async (req, res, next) => {
  try {
    const rec = await Recommendation.findOne({ _id: req.params.id, ...getOwnerFilter(req) });
    if (!rec) return res.status(404).json({ success: false, message: 'Recommendation not found.' });

    const analytics = await getAdvancedAnalytics({ userId: req.user?.id || null, period: '30d' });
    const currentCat = rec.category !== 'General' ? (analytics.categoryTotals[rec.category] || 50) : (analytics.summary.monthlyTarget || 165);
    const targetLimit = Math.max(1, Number((currentCat - (rec.estimatedCo2ReductionKg || 5)).toFixed(2)));

    const goal = await Goal.create({
      userId: req.user?.id || null,
      title: rec.title,
      description: rec.explanation,
      category: ['Transport', 'Electricity', 'Food', 'Lifestyle', 'Waste'].includes(rec.category) ? rec.category : 'All',
      period: 'monthly',
      limitKg: targetLimit,
      endDate: rec.suggestedCompletionDate || null,
      sourceRef: 'recommendation',
    });

    rec.status = 'saved';
    await rec.save();

    res.status(201).json({ success: true, data: goal });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

