const express = require('express');
const router = express.Router();
const { getDashboardData } = require('../services/dashboardService');
const { getAdvancedAnalytics } = require('../services/analyticsService');

/**
 * GET /api/dashboard
 * Returns legacy dashboard metrics plus optional analytics summary.
 */
router.get('/', async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const data = await getDashboardData({ userId });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/dashboard/analytics
 * Query: period (today|7d|30d|month|year|custom), startDate, endDate, category
 */
router.get('/analytics', async (req, res, next) => {
  try {
    const { period = '30d', startDate, endDate, category = 'All' } = req.query;
    const data = await getAdvancedAnalytics({
      userId: req.user?.id || null,
      period,
      startDate,
      endDate,
      category,
    });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
