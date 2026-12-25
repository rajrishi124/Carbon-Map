const express = require('express');
const router = express.Router();
const Activity = require('../models/Activity');
const Goal = require('../models/Goal');
const ReportRecord = require('../models/ReportRecord');
const { getOwnerFilter } = require('../middleware/auth');
const { getAdvancedAnalytics } = require('../services/analyticsService');
const { generateRuleBasedRecommendations } = require('../services/advisorService');
const { FACTOR_REGISTRY_VERSION } = require('../config/emissionFactors');

function csvEscape(val) {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

router.get('/history', async (req, res, next) => {
  try {
    const history = await ReportRecord.find(getOwnerFilter(req)).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
});

router.post('/generate', async (req, res, next) => {
  try {
    const { period = 'month', startDate, endDate, category = 'All', format = 'preview' } = req.body;
    const userId = req.user?.id || null;
    const ownerFilter = getOwnerFilter(req);

    const analytics = await getAdvancedAnalytics({ userId, period, startDate, endDate, category });
    const start = new Date(analytics.filter.start);
    const end = new Date(analytics.filter.end);

    const actFilter = { ...ownerFilter, date: { $gte: start, $lte: end } };
    if (category && category !== 'All') actFilter.category = category;

    const [activities, goals] = await Promise.all([
      Activity.find(actFilter).sort({ date: -1 }),
      Goal.find(ownerFilter),
    ]);

    const recommendations = generateRuleBasedRecommendations(analytics).slice(0, 4);

    const reportTitle = `CarbonMap ${period.charAt(0).toUpperCase() + period.slice(1)} Report (${category})`;
    await ReportRecord.create({
      userId,
      title: reportTitle,
      period: ['weekly', 'monthly', 'annual', 'custom'].includes(period) ? period : 'custom',
      startDate: start,
      endDate: end,
      category,
      format: ['preview', 'csv', 'pdf'].includes(format) ? format : 'preview',
      totalCo2Kg: analytics.summary.totalCo2,
      activitiesCount: activities.length,
    });

    res.json({
      success: true,
      data: {
        title: reportTitle,
        generatedAt: new Date().toISOString(),
        methodology: `Emissions calculated as Quantity × Applicable Emission Factor (stored in kg CO₂e). Registry version: ${FACTOR_REGISTRY_VERSION}.`,
        dataSources: 'CarbonMap legacy baseline factors + documented reference defaults (UK DESNZ/DEFRA, US EPA, IPCC, IEA/CEA India). Spend-based lifestyle items are screening estimates.',
        summary: analytics.summary,
        categoryBreakdown: analytics.categoryBreakdown,
        insights: analytics.insights,
        goalsSummary: {
          total: goals.length,
          active: goals.filter((g) => g.status === 'active').length,
          completed: goals.filter((g) => g.status === 'completed').length,
        },
        recommendations,
        activities,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/export/csv', async (req, res, next) => {
  try {
    const { period = 'month', startDate, endDate, category = 'All' } = req.query;
    const userId = req.user?.id || null;
    const ownerFilter = getOwnerFilter(req);

    const analytics = await getAdvancedAnalytics({ userId, period, startDate, endDate, category });
    const start = new Date(analytics.filter.start);
    const end = new Date(analytics.filter.end);
    const actFilter = { ...ownerFilter, date: { $gte: start, $lte: end } };
    if (category && category !== 'All') actFilter.category = category;

    const activities = await Activity.find(actFilter).sort({ date: -1 });

    const header = ['Date', 'Category', 'Activity Type', 'Quantity', 'Unit', 'Emission Factor (kg/unit)', 'Factor Version', 'CO2e (kg)', 'Source', 'Note'];
    const rows = activities.map((a) => [
      new Date(a.date).toISOString().split('T')[0],
      a.category || '',
      a.type,
      a.quantity,
      a.unit,
      a.emissionFactor,
      a.factorVersion || '1.0.0',
      a.co2,
      a.source || 'manual',
      a.note || '',
    ]);

    const csv = [header, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n');

    await ReportRecord.create({
      userId,
      title: `CSV Export (${period})`,
      period: ['weekly', 'monthly', 'annual', 'custom'].includes(period) ? period : 'custom',
      startDate: start,
      endDate: end,
      category,
      format: 'csv',
      totalCo2Kg: analytics.summary.totalCo2,
      activitiesCount: activities.length,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="carbonmap-report-${period}.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

