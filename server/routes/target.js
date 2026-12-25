const express = require('express');
const router = express.Router();
const Target = require('../models/Target');
const { getOwnerFilter } = require('../middleware/auth');

const DEFAULT_WEEKLY = 38.5;
const DEFAULT_DAILY = 5.5;
const DEFAULT_MONTHLY = 165;

router.get('/', async (req, res, next) => {
  try {
    const ownerFilter = getOwnerFilter(req);
    let targetDoc = await Target.findOne(ownerFilter);
    if (!targetDoc) {
      targetDoc = await Target.create({
        userId: req.user?.id || null,
        weeklyTarget: DEFAULT_WEEKLY,
        dailyTarget: DEFAULT_DAILY,
        monthlyTarget: DEFAULT_MONTHLY,
      });
    } else if (!targetDoc.dailyTarget) {
      targetDoc.dailyTarget = Number((targetDoc.weeklyTarget / 7).toFixed(2)) || DEFAULT_DAILY;
      await targetDoc.save();
    }

    res.json({
      success: true,
      data: {
        weeklyTarget: targetDoc.weeklyTarget,
        dailyTarget: targetDoc.dailyTarget || DEFAULT_DAILY,
        monthlyTarget: targetDoc.monthlyTarget || Number(((targetDoc.dailyTarget || DEFAULT_DAILY) * 30).toFixed(2)),
        updatedAt: targetDoc.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.put('/', async (req, res, next) => {
  try {
    const { weeklyTarget, dailyTarget, monthlyTarget } = req.body;
    const ownerFilter = getOwnerFilter(req);

    let targetDoc = await Target.findOne(ownerFilter);
    if (!targetDoc) {
      targetDoc = new Target({
        userId: req.user?.id || null,
        weeklyTarget: DEFAULT_WEEKLY,
        dailyTarget: DEFAULT_DAILY,
        monthlyTarget: DEFAULT_MONTHLY,
      });
    }

    if (weeklyTarget !== undefined) {
      const numWeekly = Number(weeklyTarget);
      if (isNaN(numWeekly) || !isFinite(numWeekly) || numWeekly <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Weekly target must be a valid positive number greater than 0.',
        });
      }
      if (numWeekly > 50000) {
        return res.status(400).json({
          success: false,
          message: 'Weekly target cannot exceed 50,000 kg.',
        });
      }
      targetDoc.weeklyTarget = numWeekly;
      if (dailyTarget === undefined) {
        targetDoc.dailyTarget = Number((numWeekly / 7).toFixed(2));
      }
      if (monthlyTarget === undefined) {
        targetDoc.monthlyTarget = Number(((numWeekly / 7) * 30).toFixed(2));
      }
    }

    if (dailyTarget !== undefined) {
      const numDaily = Number(dailyTarget);
      if (isNaN(numDaily) || !isFinite(numDaily) || numDaily <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Daily target must be a valid positive number greater than 0.',
        });
      }
      if (numDaily > 10000) {
        return res.status(400).json({
          success: false,
          message: 'Daily target cannot exceed 10,000 kg.',
        });
      }
      targetDoc.dailyTarget = numDaily;
      if (weeklyTarget === undefined) {
        targetDoc.weeklyTarget = Number((numDaily * 7).toFixed(2));
      }
      if (monthlyTarget === undefined) {
        targetDoc.monthlyTarget = Number((numDaily * 30).toFixed(2));
      }
    }

    if (monthlyTarget !== undefined) {
      const numMonthly = Number(monthlyTarget);
      if (!isNaN(numMonthly) && isFinite(numMonthly) && numMonthly > 0) {
        targetDoc.monthlyTarget = numMonthly;
      }
    }

    await targetDoc.save();

    res.json({
      success: true,
      message: `Carbon limits successfully updated to Daily: ${targetDoc.dailyTarget.toFixed(2)} kg CO₂e, Weekly: ${targetDoc.weeklyTarget.toFixed(2)} kg CO₂e.`,
      data: {
        weeklyTarget: targetDoc.weeklyTarget,
        dailyTarget: targetDoc.dailyTarget,
        monthlyTarget: targetDoc.monthlyTarget,
        updatedAt: targetDoc.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
