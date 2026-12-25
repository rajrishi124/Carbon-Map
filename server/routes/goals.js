const express = require('express');
const router = express.Router();
const Goal = require('../models/Goal');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const { getOwnerFilter } = require('../middleware/auth');
const { getPeriodRange, normalizeCategory } = require('../services/analyticsService');

async function computeGoalProgress(goal, ownerFilter) {
  const now = new Date();
  let start = goal.startDate ? new Date(goal.startDate) : new Date(now);
  let end = goal.endDate ? new Date(goal.endDate) : new Date(now);

  if (goal.period === 'daily' || goal.period === 'weekly' || goal.period === 'monthly' || goal.period === 'annual') {
    const range = getPeriodRange(goal.period === 'weekly' ? 'week' : goal.period === 'annual' ? 'year' : goal.period);
    start = range.start;
    end = range.end;
  }

  const filter = { ...ownerFilter, date: { $gte: start, $lte: end } };
  const acts = await Activity.find(filter);
  const matching = goal.category && goal.category !== 'All'
    ? acts.filter((a) => normalizeCategory(a) === goal.category)
    : acts;

  const usedKg = Number(matching.reduce((s, a) => s + (a.co2 || 0), 0).toFixed(2));
  const limitKg = Number(goal.limitKg || 1);
  const pct = Number(((usedKg / limitKg) * 100).toFixed(1));
  const remainingKg = Number(Math.max(0, limitKg - usedKg).toFixed(2));

  const totalDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
  const elapsedDays = Math.max(1, Math.min(totalDays, Math.ceil((now - start) / (1000 * 60 * 60 * 24))));
  const daysLeft = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));

  let predictedExhaustionDate = null;
  if (usedKg > 0 && usedKg < limitKg) {
    const burnRate = usedKg / elapsedDays;
    if (burnRate > 0) {
      const daysUntilFull = Math.ceil((limitKg - usedKg) / burnRate);
      if (daysUntilFull <= totalDays * 2) {
        const d = new Date(now);
        d.setDate(now.getDate() + daysUntilFull);
        predictedExhaustionDate = d.toISOString();
      }
    }
  }

  // Trigger deduplicated threshold notifications
  const thresholds = goal.notifyAtThresholds || [50, 75, 90, 100];
  const notified = new Set(goal.notifiedThresholds || []);
  let mutated = false;
  for (const t of thresholds) {
    if (pct >= t && !notified.has(t)) {
      const dedupeKey = `goal:${goal._id}:threshold:${t}`;
      const existing = await Notification.findOne({ dedupeKey });
      if (!existing) {
        await Notification.create({
          userId: goal.userId || null,
          dedupeKey,
          type: 'budget_warning',
          title: t >= 100 ? `Budget reached: ${goal.title}` : `${t}% of budget used: ${goal.title}`,
          message: `You have used ${usedKg.toFixed(2)} of ${limitKg.toFixed(2)} kg CO₂e (${pct}%) for "${goal.title}". Consider lower-emission swaps to stay on track.`,
          severity: t >= 100 ? 'danger' : t >= 90 ? 'warning' : 'info',
          actionUrl: '/goals',
        });
      }
      notified.add(t);
      mutated = true;
    }
  }
  if (mutated) {
    goal.notifiedThresholds = [...notified];
    await goal.save();
  }

  return {
    ...goal.toObject(),
    progress: {
      usedKg,
      limitKg,
      remainingKg,
      percentUsed: pct,
      isExceeded: usedKg > limitKg,
      daysLeft,
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
      activitiesCount: matching.length,
      predictedExhaustionDate,
    },
  };
}

router.get('/', async (req, res, next) => {
  try {
    const ownerFilter = getOwnerFilter(req);
    const { status } = req.query;
    const filter = { ...ownerFilter };
    if (status && status !== 'all') filter.status = status;

    const goals = await Goal.find(filter).sort({ createdAt: -1 });
    const enriched = await Promise.all(goals.map((g) => computeGoalProgress(g, ownerFilter)));
    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, description, category, period, limitKg, startDate, endDate, notifyAtThresholds, sourceRef } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Goal title is required.' });
    }
    const numLimit = Number(limitKg);
    if (!Number.isFinite(numLimit) || numLimit <= 0) {
      return res.status(400).json({ success: false, message: 'Limit must be a positive number (kg CO₂e).' });
    }
    const goal = await Goal.create({
      userId: req.user?.id || null,
      title: String(title).trim(),
      description: String(description || '').trim(),
      category: category || 'All',
      period: period || 'monthly',
      limitKg: numLimit,
      startDate: startDate ? new Date(startDate) : new Date(),
      endDate: endDate ? new Date(endDate) : null,
      notifyAtThresholds: Array.isArray(notifyAtThresholds) ? notifyAtThresholds : [50, 75, 90, 100],
      milestones: [
        { label: '25% budget checkpoint', targetPct: 25 },
        { label: '50% midpoint review', targetPct: 50 },
        { label: '75% pacing alert', targetPct: 75 },
      ],
      sourceRef: sourceRef || 'manual',
    });
    const enriched = await computeGoalProgress(goal, getOwnerFilter(req));
    res.status(201).json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const ownerFilter = getOwnerFilter(req);
    const goal = await Goal.findOne({ _id: req.params.id, ...ownerFilter });
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found.' });

    const { title, description, category, period, limitKg, status, endDate, notifyAtThresholds } = req.body;
    if (title !== undefined) goal.title = String(title).trim();
    if (description !== undefined) goal.description = String(description).trim();
    if (category !== undefined) goal.category = category;
    if (period !== undefined) goal.period = period;
    if (limitKg !== undefined) {
      const n = Number(limitKg);
      if (!Number.isFinite(n) || n <= 0) {
        return res.status(400).json({ success: false, message: 'Limit must be greater than 0.' });
      }
      goal.limitKg = n;
    }
    if (status !== undefined) goal.status = status;
    if (endDate !== undefined) goal.endDate = endDate ? new Date(endDate) : null;
    if (Array.isArray(notifyAtThresholds)) goal.notifyAtThresholds = notifyAtThresholds;

    await goal.save();
    const enriched = await computeGoalProgress(goal, ownerFilter);
    res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Goal.findOneAndDelete({ _id: req.params.id, ...getOwnerFilter(req) });
    if (!deleted) return res.status(404).json({ success: false, message: 'Goal not found.' });
    res.json({ success: true, message: 'Goal deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

