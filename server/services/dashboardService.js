const Activity = require('../models/Activity');
const Target = require('../models/Target');

/**
 * Returns the Monday 00:00:00 and Sunday 23:59:59 bounds for the given date (default: now).
 * Decision Point 3 (DP3): Strict Monday-Sunday weekly window.
 */
function getWeekBounds(refDate = new Date()) {
  const d = new Date(refDate);
  // getDay(): 0 is Sunday, 1 is Monday, ..., 6 is Saturday
  const day = d.getDay();
  // distance to previous Monday: if Sunday (0), it's 6 days back; otherwise day - 1
  const diffToMonday = day === 0 ? 6 : day - 1;

  const monday = new Date(d);
  monday.setDate(d.getDate() - diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  return { monday, sunday };
}

/**
 * Calculates day of week info (e.g. Wednesday, Day 3 of 7)
 */
function getWeekDayInfo(refDate = new Date()) {
  const d = new Date(refDate);
  const dayIndex = d.getDay(); // 0 is Sunday, 1 is Monday ...
  // Monday is Day 1, Sunday is Day 7
  const dayNumber = dayIndex === 0 ? 7 : dayIndex;
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return {
    dayName: dayNames[dayIndex],
    dayNumber,
    totalDays: 7,
    label: `${dayNames[dayIndex]} • Day ${dayNumber} of 7`,
  };
}

/**
 * Formats a Date object into YYYY-MM-DD in local time
 */
function toLocalDateStr(date = new Date()) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Generates personalized supportive nudges based on real category impact (DP1)
 */
function generateNudge(weeklyTotal, weeklyTarget, categoryBreakdown, topActivities) {
  const isExceeded = weeklyTotal > weeklyTarget;
  const diff = Number((weeklyTotal - weeklyTarget).toFixed(2));
  const progressPercent = weeklyTarget > 0 ? Number(((weeklyTotal / weeklyTarget) * 100).toFixed(1)) : 0;

  if (!isExceeded) {
    if (progressPercent >= 80) {
      return {
        status: 'near_target',
        title: "Approaching Weekly Target",
        message: `You've used ${progressPercent}% of your weekly carbon target (${weeklyTotal.toFixed(2)} / ${weeklyTarget.toFixed(2)} kg).`,
        tip: "Consider mindful adjustments for the remainder of the week to stay within your goal.",
      };
    }
    return {
      status: 'within_target',
      title: "On Track",
      message: "You're within your weekly target.",
      tip: "Keep up the sustainable choices!",
    };
  }

  // Target exceeded: ENCOURAGE + INFORM + SUGGEST (Never shame or block)
  let suggestion = "Small changes can still make a difference in your environmental footprint.";
  
  // Find highest contributing category
  const categories = Object.entries(categoryBreakdown).sort((a, b) => b[1] - a[1]);
  const highestCategory = categories.length > 0 ? categories[0][0] : 'Transport';

  if (highestCategory === 'Transport') {
    // Check specific activity if car or flight
    const carActivity = topActivities.find(a => a.type === 'car');
    if (carActivity && carActivity.co2 > 4) {
      suggestion = "Your car travel is contributing significantly to this week's footprint. Consider replacing one short car trip with public transport (bus emits 60% less CO₂ per km).";
    } else {
      suggestion = "Transport is your largest emission source this week. Walking, cycling, or shared transit for short commutes can meaningfully reduce your impact.";
    }
  } else if (highestCategory === 'Food') {
    const nonVeg = topActivities.find(a => a.type === 'non_veg_meal');
    if (nonVeg) {
      suggestion = "Non-vegetarian meals are a significant part of your footprint this week. Swapping just one non-vegetarian meal for a vegetarian option saves ~1.50 kg CO₂.";
    } else {
      suggestion = "Dietary choices make a big impact. Local and plant-rich meals help keep your footprint low.";
    }
  } else if (highestCategory === 'Electricity') {
    suggestion = "Electricity is a significant part of your footprint this week. Consider reducing standby power, turning off unused cooling or appliances, or utilizing natural lighting.";
  }

  return {
    status: 'exceeded',
    title: "You're above your weekly carbon target",
    supportiveText: "That's okay — small changes can still make a difference.",
    diffKg: diff,
    suggestion,
    highestCategory,
  };
}

/**
 * Aggregates all dashboard metrics in one fast query set.
 */
async function getDashboardData(options = {}) {
  const userId = options.userId || null;
  const ownerFilter = userId ? { userId } : { $or: [{ userId: null }, { userId: { $exists: false } }] };
  const now = new Date();
  const { monday, sunday } = getWeekBounds(now);
  const dayInfo = getWeekDayInfo(now);

  // Retrieve current weekly and daily carbon limits (defaults: Weekly 38.5 kg, Daily 5.5 kg)
  let targetDoc = await Target.findOne(ownerFilter);
  if (!targetDoc) {
    targetDoc = await Target.create({ userId, weeklyTarget: 38.5, dailyTarget: 5.5, monthlyTarget: 165 });
  } else if (!targetDoc.dailyTarget) {
    targetDoc.dailyTarget = Number((targetDoc.weeklyTarget / 7).toFixed(2)) || 5.5;
    await targetDoc.save();
  }
  const weeklyTarget = targetDoc.weeklyTarget;
  const dailyTarget = targetDoc.dailyTarget || 5.5;

  // 1. All-time Total CO₂
  const totalResult = await Activity.aggregate([
    { $match: ownerFilter },
    { $group: { _id: null, totalCo2: { $sum: '$co2' }, totalActivities: { $sum: 1 } } },
  ]);
  const totalCo2 = totalResult.length > 0 ? Number(totalResult[0].totalCo2.toFixed(2)) : 0;
  const totalActivitiesCount = totalResult.length > 0 ? totalResult[0].totalActivities : 0;

  // 2. This Week's Activities (Monday 00:00 to Sunday 23:59)
  const weekActivities = await Activity.find({
    ...ownerFilter,
    date: { $gte: monday, $lte: sunday },
  }).sort({ date: 1 });

  const weeklyTotal = Number(
    weekActivities.reduce((acc, curr) => acc + curr.co2, 0).toFixed(2)
  );

  const remaining = Number(Math.max(0, weeklyTarget - weeklyTotal).toFixed(2));
  const progressPercent = weeklyTarget > 0 ? Number(((weeklyTotal / weeklyTarget) * 100).toFixed(1)) : 0;

  // 3. Category Breakdown (all 5 categories)
  const categoryBreakdown = {
    Transport: 0,
    Electricity: 0,
    Food: 0,
    Lifestyle: 0,
    Waste: 0,
  };

  const resolveCategory = (act) => {
    if (act.category && categoryBreakdown[act.category] !== undefined) return act.category;
    if (['car', 'petrol_car', 'diesel_car', 'electric_car', 'bike', 'bus', 'train', 'flight', 'cycling', 'walking'].includes(act.type)) return 'Transport';
    if (['electricity', 'electricity_renewable', 'lpg', 'wood', 'coal'].includes(act.type)) return 'Electricity';
    if (['veg_meal', 'non_veg_meal', 'plant_based_meal', 'meat_beef', 'dairy', 'food_waste'].includes(act.type)) return 'Food';
    if (['shopping', 'clothing', 'electronics', 'household'].includes(act.type)) return 'Lifestyle';
    if (['general_waste', 'recycling', 'composting'].includes(act.type)) return 'Waste';
    return 'Transport';
  };

  const activityTypeTotals = {};

  weekActivities.forEach((act) => {
    const cat = resolveCategory(act);
    categoryBreakdown[cat] += act.co2;
    activityTypeTotals[act.type] = (activityTypeTotals[act.type] || 0) + act.co2;
  });

  Object.keys(categoryBreakdown).forEach((k) => {
    categoryBreakdown[k] = Number(categoryBreakdown[k].toFixed(2));
  });

  // 4. Daily Trend Data (Monday through Sunday)
  const trendDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dailyMap = {};
  
  // Initialize 7 days with zero using local date string to prevent timezone offset shifts
  trendDays.forEach((dayName, idx) => {
    const dayDate = new Date(monday);
    dayDate.setDate(monday.getDate() + idx);
    const dateStr = toLocalDateStr(dayDate);
    dailyMap[dateStr] = {
      day: dayName.slice(0, 3), // Mon, Tue...
      fullDay: dayName,
      date: dateStr,
      co2: 0,
      activitiesCount: 0,
      categories: {
        Transport: 0,
        Electricity: 0,
        Food: 0,
        Lifestyle: 0,
        Waste: 0,
      },
    };
  });

  // Aggregate actual week activities by day
  weekActivities.forEach((act) => {
    const actDateStr = toLocalDateStr(act.date);
    if (dailyMap[actDateStr]) {
      dailyMap[actDateStr].co2 = Number((dailyMap[actDateStr].co2 + act.co2).toFixed(2));
      dailyMap[actDateStr].activitiesCount += 1;
      const cat = resolveCategory(act);
      dailyMap[actDateStr].categories[cat] = Number(
        (dailyMap[actDateStr].categories[cat] + act.co2).toFixed(2)
      );
    }
  });

  const trendData = Object.values(dailyMap);

  // Today's emissions vs Daily Target
  const todayStr = toLocalDateStr(now);
  const todayTotal = dailyMap[todayStr] ? dailyMap[todayStr].co2 : 0;
  const todayActivitiesCount = dailyMap[todayStr] ? dailyMap[todayStr].activitiesCount : 0;
  const isDailyExceeded = todayTotal > dailyTarget;
  const dailyRemaining = Number(Math.max(0, dailyTarget - todayTotal).toFixed(2));
  const dailyProgressPercent = dailyTarget > 0 ? Number(((todayTotal / dailyTarget) * 100).toFixed(1)) : 0;

  // 5. Top activities for nudge & eco coach
  const topActivities = Object.entries(activityTypeTotals).map(([type, co2]) => ({
    type,
    co2: Number(co2.toFixed(2)),
  })).sort((a, b) => b.co2 - a.co2);

  // 6. Generate Nudge (DP1)
  const nudge = generateNudge(weeklyTotal, weeklyTarget, categoryBreakdown, topActivities);

  // Recent 5 activities
  const recentActivities = await Activity.find(ownerFilter).sort({ date: -1, createdAt: -1 }).limit(5);

  return {
    stats: {
      totalCo2,
      weeklyTotal,
      weeklyTarget,
      dailyTarget,
      monthlyTarget: targetDoc.monthlyTarget || Number((dailyTarget * 30).toFixed(2)),
      todayTotal,
      todayActivitiesCount,
      remaining,
      dailyRemaining,
      progressPercent,
      dailyProgressPercent,
      isExceeded: weeklyTotal > weeklyTarget,
      isDailyExceeded,
      totalActivitiesCount,
    },
    weekInfo: {
      monday: monday.toISOString(),
      sunday: sunday.toISOString(),
      formattedRange: `${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
      ...dayInfo,
    },
    trendData,
    categoryBreakdown: [
      { name: 'Transport', value: categoryBreakdown.Transport, color: '#16A34A' },
      { name: 'Electricity', value: categoryBreakdown.Electricity, color: '#F59E0B' },
      { name: 'Food', value: categoryBreakdown.Food, color: '#064E3B' },
      { name: 'Lifestyle', value: categoryBreakdown.Lifestyle, color: '#14B8A6' },
      { name: 'Waste', value: categoryBreakdown.Waste, color: '#64748B' },
    ],
    nudge,
    recentActivities,
  };
}

module.exports = {
  getWeekBounds,
  getWeekDayInfo,
  getDashboardData,
  generateNudge,
  toLocalDateStr,
};
