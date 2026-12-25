const Activity = require('../models/Activity');
const Target = require('../models/Target');
const Goal = require('../models/Goal');
const { toLocalDateStr, getWeekBounds } = require('./dashboardService');

function round2(n) {
  return Number((Number(n) || 0).toFixed(2));
}

function getPeriodRange(period = '30d', startDateParam, endDateParam) {
  const now = new Date();
  let start = new Date(now);
  let end = new Date(now);
  end.setHours(23, 59, 59, 999);

  if (period === 'today') {
    start.setHours(0, 0, 0, 0);
  } else if (period === '7d' || period === 'week') {
    if (period === 'week') {
      const bounds = getWeekBounds(now);
      return { start: bounds.monday, end: bounds.sunday, daysCount: 7 };
    }
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else if (period === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  } else if (period === 'year') {
    start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
  } else if (period === 'custom' && (startDateParam || endDateParam)) {
    if (startDateParam && /^\d{4}-\d{2}-\d{2}$/.test(startDateParam)) {
      const [y, m, d] = startDateParam.split('-').map(Number);
      start = new Date(y, m - 1, d, 0, 0, 0, 0);
    } else if (startDateParam) {
      start = new Date(startDateParam);
      start.setHours(0, 0, 0, 0);
    } else {
      start.setDate(now.getDate() - 29);
      start.setHours(0, 0, 0, 0);
    }
    if (endDateParam && /^\d{4}-\d{2}-\d{2}$/.test(endDateParam)) {
      const [y, m, d] = endDateParam.split('-').map(Number);
      end = new Date(y, m - 1, d, 23, 59, 59, 999);
    } else if (endDateParam) {
      end = new Date(endDateParam);
      end.setHours(23, 59, 59, 999);
    }
  } else {
    // default last 30 days
    start.setDate(now.getDate() - 29);
    start.setHours(0, 0, 0, 0);
  }

  const daysCount = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
  return { start, end, daysCount };
}

function normalizeCategory(act) {
  if (act.category && ['Transport', 'Electricity', 'Food', 'Lifestyle', 'Waste'].includes(act.category)) {
    return act.category;
  }
  if (['car', 'petrol_car', 'diesel_car', 'electric_car', 'bike', 'bus', 'train', 'flight', 'cycling', 'walking'].includes(act.type)) {
    return 'Transport';
  }
  if (['electricity', 'electricity_renewable', 'lpg', 'wood', 'coal'].includes(act.type)) {
    return 'Electricity';
  }
  if (['veg_meal', 'non_veg_meal', 'plant_based_meal', 'meat_beef', 'dairy', 'food_waste'].includes(act.type)) {
    return 'Food';
  }
  if (['shopping', 'clothing', 'electronics', 'household'].includes(act.type)) {
    return 'Lifestyle';
  }
  if (['general_waste', 'recycling', 'composting'].includes(act.type)) {
    return 'Waste';
  }
  return 'Transport';
}

async function getAdvancedAnalytics({ userId = null, period = '30d', startDate, endDate, category = 'All' } = {}) {
  const ownerFilter = userId ? { userId } : { $or: [{ userId: null }, { userId: { $exists: false } }] };
  const now = new Date();
  const { start, end, daysCount } = getPeriodRange(period, startDate, endDate);

  // Previous equal-length window for delta comparison
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - (end.getTime() - start.getTime()));

  const baseFilter = { ...ownerFilter };
  if (category && category !== 'All') {
    baseFilter.category = category;
  }

  const [periodActivities, prevActivities, yearActivities, targetDoc, activeGoalsCount] = await Promise.all([
    Activity.find({ ...baseFilter, date: { $gte: start, $lte: end } }).sort({ date: 1 }),
    Activity.find({ ...baseFilter, date: { $gte: prevStart, $lte: prevEnd } }),
    Activity.find({
      ...ownerFilter,
      date: { $gte: new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0), $lte: end },
    }).sort({ date: 1 }),
    Target.findOne(ownerFilter),
    Goal.countDocuments({ ...ownerFilter, status: 'active' }),
  ]);

  const dailyTarget = targetDoc?.dailyTarget || 5.5;
  const weeklyTarget = targetDoc?.weeklyTarget || 38.5;
  const monthlyTarget = targetDoc?.monthlyTarget || Number((dailyTarget * 30).toFixed(2));

  const periodTotal = round2(periodActivities.reduce((s, a) => s + (a.co2 || 0), 0));
  const prevTotal = round2(prevActivities.reduce((s, a) => s + (a.co2 || 0), 0));
  const changePct = prevTotal > 0 ? round2(((periodTotal - prevTotal) / prevTotal) * 100) : null;

  // Month-to-date emissions for monthly KPI & month-end projection
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const monthDaysTotal = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysElapsed = Math.max(1, now.getDate());
  const monthActs = yearActivities.filter((a) => new Date(a.date) >= monthStart);
  const monthlyTotal = round2(monthActs.reduce((s, a) => s + (a.co2 || 0), 0));
  const projectedMonthEnd = round2((monthlyTotal / daysElapsed) * monthDaysTotal);

  const dailyAverage = round2(periodTotal / Math.max(1, daysCount));
  const budgetForPeriod = round2(dailyTarget * Math.max(1, daysCount));
  const budgetRemaining = round2(Math.max(0, monthlyTarget - monthlyTotal));

  // Sustainability score (0–100) derived honestly from daily avg vs target (no data -> null)
  let sustainabilityScore = null;
  if (periodActivities.length > 0) {
    const ratio = dailyAverage / Math.max(0.1, dailyTarget);
    sustainabilityScore = Math.max(0, Math.min(100, Math.round(110 - ratio * 45)));
  }

  // Category breakdown (all 5 categories)
  const categoryTotals = { Transport: 0, Electricity: 0, Food: 0, Lifestyle: 0, Waste: 0 };
  const prevCategoryTotals = { Transport: 0, Electricity: 0, Food: 0, Lifestyle: 0, Waste: 0 };

  periodActivities.forEach((a) => {
    const cat = normalizeCategory(a);
    categoryTotals[cat] = round2(categoryTotals[cat] + (a.co2 || 0));
  });
  prevActivities.forEach((a) => {
    const cat = normalizeCategory(a);
    prevCategoryTotals[cat] = round2(prevCategoryTotals[cat] + (a.co2 || 0));
  });

  // Daily series (cap at 366 days)
  const dailyMap = {};
  const chartDays = Math.min(daysCount, 90);
  for (let i = chartDays - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    const key = toLocalDateStr(d);
    dailyMap[key] = {
      date: key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      co2: 0,
      count: 0,
    };
  }
  periodActivities.forEach((a) => {
    const key = toLocalDateStr(a.date);
    if (dailyMap[key]) {
      dailyMap[key].co2 = round2(dailyMap[key].co2 + (a.co2 || 0));
      dailyMap[key].count += 1;
    }
  });
  const dailySeries = Object.values(dailyMap);

  // Monthly comparison bar chart (12 months of current year)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlySeries = monthNames.map((m, idx) => ({ month: m, index: idx, co2: 0, budget: monthlyTarget }));
  yearActivities.forEach((a) => {
    const mIdx = new Date(a.date).getMonth();
    if (monthlySeries[mIdx]) {
      monthlySeries[mIdx].co2 = round2(monthlySeries[mIdx].co2 + (a.co2 || 0));
    }
  });

  // Annual activity heatmap (last 365 days)
  const heatmapMap = {};
  yearActivities.forEach((a) => {
    const k = toLocalDateStr(a.date);
    heatmapMap[k] = round2((heatmapMap[k] || 0) + (a.co2 || 0));
  });
  const heatmapData = Object.entries(heatmapMap).map(([date, co2]) => ({ date, co2 }));

  // Insights derived strictly from real period & previous data
  const sortedCats = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  const highestCategory = sortedCats[0]?.[1] > 0 ? { name: sortedCats[0][0], value: sortedCats[0][1] } : null;

  let largestIncrease = null;
  let bestImprovement = null;
  for (const [cat, val] of Object.entries(categoryTotals)) {
    const prev = prevCategoryTotals[cat] || 0;
    const diff = round2(val - prev);
    if (diff > 0 && (!largestIncrease || diff > largestIncrease.diffKg)) {
      largestIncrease = { name: cat, diffKg: diff };
    }
    if (diff < 0 && (!bestImprovement || diff < bestImprovement.diffKg)) {
      bestImprovement = { name: cat, diffKg: diff };
    }
  }

  // Estimated savings vs budget when under monthly pace
  const estimatedSavingsKg =
    monthActs.length > 0 && projectedMonthEnd < monthlyTarget
      ? round2(monthlyTarget - projectedMonthEnd)
      : 0;

  return {
    filter: { period, start: start.toISOString(), end: end.toISOString(), category, daysCount },
    summary: {
      totalCo2: periodTotal,
      dailyAverage,
      monthlyEmissionsKg: monthlyTotal,
      previousPeriodCo2: prevTotal,
      changePct,
      budgetRemaining,
      budgetForPeriod,
      monthlyTarget,
      weeklyTarget,
      dailyTarget,
      sustainabilityScore,
      estimatedSavingsKg,
      activeGoals: activeGoalsCount,
      activitiesCount: periodActivities.length,
      projectedMonthEnd,
    },
    categoryTotals,
    categoryBreakdown: [
      { name: 'Transport', value: categoryTotals.Transport, color: '#16A34A' },
      { name: 'Electricity', value: categoryTotals.Electricity, color: '#F59E0B' },
      { name: 'Food', value: categoryTotals.Food, color: '#064E3B' },
      { name: 'Lifestyle', value: categoryTotals.Lifestyle, color: '#14B8A6' },
      { name: 'Waste', value: categoryTotals.Waste, color: '#64748B' },
    ],
    dailySeries,
    monthlySeries,
    heatmapData,
    insights: {
      highestCategory,
      largestIncrease,
      bestImprovement,
      projectedMonthEnd,
      recommendedAction: highestCategory
        ? `Focus on ${highestCategory.name} (${highestCategory.value.toFixed(2)} kg CO₂e) — open What-If Simulator or AI Carbon Advisor for quantified swaps.`
        : 'Log your first activity to unlock personalized insights.',
    },
  };
}

module.exports = {
  getAdvancedAnalytics,
  getPeriodRange,
  normalizeCategory,
};

