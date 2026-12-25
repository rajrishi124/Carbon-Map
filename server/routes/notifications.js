const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { getOwnerFilter } = require('../middleware/auth');
const { getAdvancedAnalytics } = require('../services/analyticsService');

router.get('/', async (req, res, next) => {
  try {
    const ownerFilter = getOwnerFilter(req);
    const { unreadOnly } = req.query;
    const filter = { ...ownerFilter };
    if (unreadOnly === 'true') filter.read = false;

    const [items, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(100),
      Notification.countDocuments({ ...ownerFilter, read: false }),
    ]);

    res.json({ success: true, unreadCount, data: items });
  } catch (err) {
    next(err);
  }
});

router.post('/generate-insights', async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const analytics = await getAdvancedAnalytics({ userId, period: '30d' });
    const created = [];

    const nowKey = new Date().toISOString().slice(0, 7); // YYYY-MM
    if (analytics.insights.largestIncrease && analytics.insights.largestIncrease.diffKg > 5) {
      const inc = analytics.insights.largestIncrease;
      const dedupeKey = `spike:${userId || 'guest'}:${nowKey}:${inc.name}`;
      if (!(await Notification.findOne({ dedupeKey }))) {
        created.push(
          await Notification.create({
            userId,
            dedupeKey,
            type: 'emission_spike',
            title: `Unusual increase in ${inc.name}`,
            message: `${inc.name} rose by +${inc.diffKg.toFixed(2)} kg CO₂e compared to the previous 30-day window.`,
            severity: 'warning',
            actionUrl: '/advisor',
          })
        );
      }
    }

    const monthlyPct = analytics.summary.monthlyTarget > 0
      ? Math.round((analytics.summary.monthlyEmissionsKg / analytics.summary.monthlyTarget) * 100)
      : 0;
    if (monthlyPct >= 80 && analytics.summary.activitiesCount > 0) {
      const dedupeKey = `monthly_budget:${userId || 'guest'}:${nowKey}:${monthlyPct >= 100 ? '100' : '80'}`;
      if (!(await Notification.findOne({ dedupeKey }))) {
        created.push(
          await Notification.create({
            userId,
            dedupeKey,
            type: 'budget_warning',
            title: monthlyPct >= 100 ? 'Monthly carbon budget exceeded' : `Monthly carbon budget at ${monthlyPct}%`,
            message: `You have logged ${analytics.summary.monthlyEmissionsKg.toFixed(2)} kg of your ${analytics.summary.monthlyTarget.toFixed(2)} kg monthly target.`,
            severity: monthlyPct >= 100 ? 'danger' : 'warning',
            actionUrl: '/goals',
          })
        );
      }
    }

    res.json({ success: true, createdCount: created.length, data: created });
  } catch (err) {
    next(err);
  }
});

router.put('/:id/read', async (req, res, next) => {
  try {
    const doc = await Notification.findOneAndUpdate(
      { _id: req.params.id, ...getOwnerFilter(req) },
      { read: true },
      { new: true }
    );
    if (!doc) return res.status(404).json({ success: false, message: 'Notification not found.' });
    res.json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

router.put('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany({ ...getOwnerFilter(req), read: false }, { read: true });
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, ...getOwnerFilter(req) });
    res.json({ success: true, message: 'Notification deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

