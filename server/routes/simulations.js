const express = require('express');
const router = express.Router();
const Simulation = require('../models/Simulation');
const Goal = require('../models/Goal');
const { getOwnerFilter } = require('../middleware/auth');
const { runWhatIfSimulation, SCENARIO_PRESETS } = require('../services/simulationService');
const { getAdvancedAnalytics } = require('../services/analyticsService');

router.get('/presets', (req, res) => {
  res.json({ success: true, data: SCENARIO_PRESETS });
});

router.get('/baseline', async (req, res, next) => {
  try {
    const analytics = await getAdvancedAnalytics({ userId: req.user?.id || null, period: '30d' });
    const ct = analytics.categoryTotals;
    res.json({
      success: true,
      data: {
        transportKg: ct.Transport || 0,
        electricityKg: ct.Electricity || 0,
        foodKg: ct.Food || 0,
        lifestyleKg: ct.Lifestyle || 0,
        wasteKg: ct.Waste || 0,
        monthlyTotalKg: analytics.summary.totalCo2 || 0,
        source: analytics.summary.activitiesCount > 0 ? 'actual' : 'manual',
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/calculate', (req, res) => {
  try {
    const { baseline, adjustments } = req.body;
    const result = runWhatIfSimulation(baseline, adjustments);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/', async (req, res, next) => {
  try {
    const list = await Simulation.find(getOwnerFilter(req)).sort({ createdAt: -1 });
    res.json({ success: true, count: list.length, data: list });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, description, baseline, adjustments } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Scenario name is required.' });
    }
    const simResult = runWhatIfSimulation(baseline, adjustments);
    const saved = await Simulation.create({
      userId: req.user?.id || null,
      name: String(name).trim(),
      description: String(description || '').trim(),
      baseline: {
        ...simResult.baseline,
        source: baseline?.source === 'actual' ? 'actual' : 'manual',
      },
      adjustments: adjustments || {},
      results: {
        projectedMonthlyKg: simResult.projectedMonthlyKg,
        monthlyReductionKg: simResult.monthlyReductionKg,
        annualReductionKg: simResult.annualReductionKg,
        percentImprovement: simResult.percentImprovement,
        estimatedMonthlySavingsUsd: simResult.estimatedMonthlySavingsUsd,
        estimatedAnnualSavingsUsd: simResult.estimatedAnnualSavingsUsd,
        implementationCostUsd: simResult.implementationCostUsd,
        paybackMonths: simResult.paybackMonths,
        breakdown: simResult.breakdown,
      },
      assumptions: simResult.assumptions,
    });
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/to-goal', async (req, res, next) => {
  try {
    const sim = await Simulation.findOne({ _id: req.params.id, ...getOwnerFilter(req) });
    if (!sim) return res.status(404).json({ success: false, message: 'Simulation not found.' });
    const limitKg = Math.max(1, Number((sim.results?.projectedMonthlyKg || 100).toFixed(2)));
    const goal = await Goal.create({
      userId: req.user?.id || null,
      title: `Reach "${sim.name}" target`,
      description: `Converted from What-If scenario: cut ${sim.results?.monthlyReductionKg || 0} kg CO₂e/month (-${sim.results?.percentImprovement || 0}%).`,
      category: 'All',
      period: 'monthly',
      limitKg,
      sourceRef: 'simulation',
    });
    res.status(201).json({ success: true, data: goal });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Simulation.findOneAndDelete({ _id: req.params.id, ...getOwnerFilter(req) });
    if (!deleted) return res.status(404).json({ success: false, message: 'Simulation not found.' });
    res.json({ success: true, message: 'Scenario deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

