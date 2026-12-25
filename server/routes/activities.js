const express = require('express');
const router = express.Router();
const Activity = require('../models/Activity');
const { calculateCarbon } = require('../services/carbonCalculator');
const { validateActivityInput } = require('../middleware/validation');
const { getWeekBounds } = require('../services/dashboardService');
const { getOwnerFilter } = require('../middleware/auth');

function parseLocalDate(dateInput, endOfDay = false) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [year, month, day] = dateInput.trim().split('-').map(Number);
    const d = new Date(year, month - 1, day);
    if (endOfDay) d.setHours(23, 59, 59, 999);
    else d.setHours(0, 0, 0, 0);
    return d;
  }
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return null;
  if (endOfDay) d.setHours(23, 59, 59, 999);
  return d;
}

/**
 * GET /api/activities
 * Supports: type, category, period, startDate, endDate, search, sort, page, limit
 */
router.get('/', async (req, res, next) => {
  try {
    const { type, category, period, startDate, endDate, search, sort = 'date_desc', page, limit } = req.query;
    const filter = { ...getOwnerFilter(req) };

    if (type && type !== 'all') {
      filter.type = String(type).toLowerCase();
    }
    if (category && category !== 'all' && category !== 'All') {
      filter.category = String(category);
    }
    if (search && String(search).trim()) {
      const safe = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$and = (filter.$and || []).concat([{ note: { $regex: safe, $options: 'i' } }]);
    }

    if (period && period !== 'custom') {
      const now = new Date();
      if (period === 'today') {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);
        const end = new Date(now);
        end.setHours(23, 59, 59, 999);
        filter.date = { $gte: start, $lte: end };
      } else if (period === '7d') {
        const start = new Date(now);
        start.setDate(now.getDate() - 6);
        start.setHours(0, 0, 0, 0);
        const end = new Date(now);
        end.setHours(23, 59, 59, 999);
        filter.date = { $gte: start, $lte: end };
      } else if (period === '30d') {
        const start = new Date(now);
        start.setDate(now.getDate() - 29);
        start.setHours(0, 0, 0, 0);
        const end = new Date(now);
        end.setHours(23, 59, 59, 999);
        filter.date = { $gte: start, $lte: end };
      } else if (period === 'week') {
        const { monday, sunday } = getWeekBounds(now);
        filter.date = { $gte: monday, $lte: sunday };
      } else if (period === 'month') {
        const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        filter.date = { $gte: start, $lte: end };
      } else if (period === 'year') {
        const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
        const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
        filter.date = { $gte: start, $lte: end };
      }
    } else if (startDate || endDate) {
      const start = startDate ? parseLocalDate(startDate, false) : null;
      const end = endDate ? parseLocalDate(endDate, true) : null;
      if ((startDate && !start) || (endDate && !end)) {
        return res.status(400).json({ success: false, message: 'Invalid date format provided.' });
      }
      if (start && end && start > end) {
        return res.status(400).json({ success: false, message: 'Start date cannot be after end date.' });
      }
      filter.date = {};
      if (start) filter.date.$gte = start;
      if (end) filter.date.$lte = end;
    }

    const sortMap = {
      date_desc: { date: -1, createdAt: -1 },
      date_asc: { date: 1, createdAt: 1 },
      co2_desc: { co2: -1 },
      co2_asc: { co2: 1 },
    };
    const sortObj = sortMap[sort] || sortMap.date_desc;

    let query = Activity.find(filter).sort(sortObj);
    const totalCount = await Activity.countDocuments(filter);

    if (page || limit) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 25));
      query = query.skip((pageNum - 1) * limitNum).limit(limitNum);
      const activities = await query;
      return res.json({
        success: true,
        count: activities.length,
        totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalCount / limitNum),
        data: activities,
      });
    }

    const activities = await query;
    res.json({
      success: true,
      count: activities.length,
      totalCount,
      data: activities,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/activities/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const activity = await Activity.findOne({ _id: req.params.id, ...getOwnerFilter(req) });
    if (!activity) {
      return res.status(404).json({ success: false, message: 'Activity not found.' });
    }
    res.json({ success: true, data: activity });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/activities
 * Deterministic calculation with optional unit conversion, regional grid override & offline sync dedupe
 */
router.post('/', validateActivityInput, async (req, res, next) => {
  try {
    const { type, quantity, unit, region, date, note, isRecurring, recurrence, source, clientSyncId } = req.body;

    // Prevent duplicate sync when reconnecting offline queue
    if (clientSyncId) {
      const existing = await Activity.findOne({ clientSyncId, ...getOwnerFilter(req) });
      if (existing) {
        return res.status(200).json({
          success: true,
          deduplicated: true,
          message: 'Activity already synced.',
          data: existing,
        });
      }
    }

    const calcResult = calculateCarbon(type, quantity, { unit, region });
    const parsedActivityDate = date ? parseLocalDate(date, false) : new Date();
    if (!parsedActivityDate) {
      return res.status(400).json({ success: false, message: 'Invalid date format provided.' });
    }

    const newActivity = new Activity({
      userId: req.user?.id || null,
      type: calcResult.type,
      category: calcResult.category,
      quantity: calcResult.quantity,
      unit: calcResult.unit,
      inputQuantity: calcResult.inputQuantity,
      inputUnit: calcResult.inputUnit,
      emissionFactor: calcResult.emissionFactor,
      factorId: calcResult.factorId,
      factorVersion: calcResult.factorVersion,
      region: calcResult.region,
      factorStatus: calcResult.factorStatus,
      co2: calcResult.co2,
      date: parsedActivityDate,
      note: note ? String(note).trim().slice(0, 300) : '',
      isRecurring: Boolean(isRecurring),
      recurrence: isRecurring ? (recurrence || 'weekly') : 'none',
      source: source || 'manual',
      clientSyncId: clientSyncId || null,
    });

    const saved = await newActivity.save();

    res.status(201).json({
      success: true,
      message: `Activity logged successfully — ${saved.co2.toFixed(2)} kg CO₂e added.`,
      data: saved,
      calculationBreakdown: {
        formula: calcResult.formula,
        quantity: calcResult.quantity,
        unit: calcResult.unit,
        factor: calcResult.emissionFactor,
        factorVersion: calcResult.factorVersion,
        sourceOrg: calcResult.sourceOrg,
        factorStatus: calcResult.factorStatus,
        co2: calcResult.co2,
      },
    });
  } catch (error) {
    if (error.isAbsurdInput) {
      return res.status(400).json({
        success: false,
        isAbsurdInput: true,
        maxThreshold: error.maxThreshold,
        unit: error.unit,
        message: error.message,
      });
    }
    next(error);
  }
});

/**
 * PUT /api/activities/:id
 * Edit an activity and deterministically recalculate CO₂e preserving latest factor version
 */
router.put('/:id', async (req, res, next) => {
  try {
    const activity = await Activity.findOne({ _id: req.params.id, ...getOwnerFilter(req) });
    if (!activity) {
      return res.status(404).json({ success: false, message: 'Activity not found.' });
    }

    const nextType = req.body.type !== undefined ? req.body.type : activity.type;
    const nextQty = req.body.quantity !== undefined ? req.body.quantity : activity.quantity;
    const nextUnit = req.body.unit !== undefined ? req.body.unit : undefined;
    const nextRegion = req.body.region !== undefined ? req.body.region : activity.region;

    const calcResult = calculateCarbon(nextType, nextQty, { unit: nextUnit, region: nextRegion });

    activity.type = calcResult.type;
    activity.category = calcResult.category;
    activity.quantity = calcResult.quantity;
    activity.unit = calcResult.unit;
    activity.inputQuantity = calcResult.inputQuantity;
    activity.inputUnit = calcResult.inputUnit;
    activity.emissionFactor = calcResult.emissionFactor;
    activity.factorId = calcResult.factorId;
    activity.factorVersion = calcResult.factorVersion;
    activity.region = calcResult.region;
    activity.factorStatus = calcResult.factorStatus;
    activity.co2 = calcResult.co2;

    if (req.body.date !== undefined) {
      const parsed = parseLocalDate(req.body.date, false);
      if (!parsed) {
        return res.status(400).json({ success: false, message: 'Invalid date format provided.' });
      }
      activity.date = parsed;
    }
    if (req.body.note !== undefined) {
      activity.note = String(req.body.note).trim().slice(0, 300);
    }
    if (req.body.isRecurring !== undefined) {
      activity.isRecurring = Boolean(req.body.isRecurring);
    }
    if (req.body.recurrence !== undefined) {
      activity.recurrence = req.body.recurrence;
    }

    const updated = await activity.save();
    res.json({
      success: true,
      message: `Activity updated — ${updated.co2.toFixed(2)} kg CO₂e.`,
      data: updated,
    });
  } catch (error) {
    if (error.isAbsurdInput) {
      return res.status(400).json({
        success: false,
        isAbsurdInput: true,
        maxThreshold: error.maxThreshold,
        unit: error.unit,
        message: error.message,
      });
    }
    next(error);
  }
});

/**
 * DELETE /api/activities/:id
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Activity.findOneAndDelete({ _id: req.params.id, ...getOwnerFilter(req) });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Activity not found or already deleted.' });
    }
    res.json({
      success: true,
      message: 'Activity deleted successfully.',
      data: { id: deleted._id, co2: deleted.co2 },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
