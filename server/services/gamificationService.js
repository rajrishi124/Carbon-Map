/**
 * Deterministic Gamification & Virtual Forest Engine.
 * Clearly marks all virtual trees as symbolic digital rewards — NOT real tree planting or carbon offsets.
 */

const BADGE_CATALOG = [
  { id: 'first-log', title: 'First Carbon Calculation', description: 'Logged your very first carbon activity.', xp: 50, icon: 'Sparkles', rule: (s) => s.totalActivities >= 1 },
  { id: 'green-beginner', title: 'Green Beginner', description: 'Logged 5 or more activities across any category.', xp: 75, icon: 'Leaf', rule: (s) => s.totalActivities >= 5 },
  { id: 'transit-champ', title: 'Public Transport Champion', description: 'Logged 3+ bus, train, cycling, or walking trips.', xp: 120, icon: 'Train', rule: (s) => s.ecoTransitCount >= 3 },
  { id: 'energy-saver', title: 'Energy Saver', description: 'Tracked electricity or renewable energy usage.', xp: 80, icon: 'Zap', rule: (s) => s.energyLogs >= 2 },
  { id: 'recycling-hero', title: 'Recycling Hero', description: 'Recorded recycling or composting activities.', xp: 100, icon: 'Recycle', rule: (s) => s.wasteGreenCount >= 1 },
  { id: 'streak-7', title: 'Seven-Day Streak', description: 'Maintained a 7-day logging streak.', xp: 200, icon: 'Flame', rule: (s) => s.streakDays >= 7 },
  { id: 'reduction-champ', title: 'Carbon Reduction Champion', description: 'Saved 20+ kg CO₂e or stayed under target for 10+ logs.', xp: 250, icon: 'Award', rule: (s) => s.totalActivities >= 15 && s.activeGoals >= 1 },
];

const CHALLENGE_CATALOG = [
  { id: 'log-3-transit', title: 'Low-Carbon Commute Week', description: 'Log 3 bus, train, bike, or walk trips.', target: 3, metric: 'ecoTransitCount', xp: 100 },
  { id: 'plant-meals-5', title: 'Plant-Forward Plate', description: 'Log 5 vegetarian or plant-based meals.', target: 5, metric: 'vegMealCount', xp: 90 },
  { id: 'diverse-logs-4', title: 'Full Footprint Explorer', description: 'Log activities across at least 3 different categories.', target: 3, metric: 'distinctCategories', xp: 120 },
  { id: 'goal-setter', title: 'Target Setter', description: 'Create at least 1 active carbon budget or goal.', target: 1, metric: 'activeGoals', xp: 75 },
  { id: 'waste-tracker', title: 'Zero-Waste Starter', description: 'Log 1 recycling or composting entry.', target: 1, metric: 'wasteGreenCount', xp: 80 },
];

const TREE_SPECIES = [
  { id: 'neem', species: 'Neem Sapling', minXp: 0, color: '#22C55E', note: 'Symbolic starter tree for beginning your sustainability journey.' },
  { id: 'banyan', species: 'Emerald Banyan', minXp: 150, color: '#16A34A', note: 'Unlocked at 150 XP.' },
  { id: 'oak', species: 'Nordic Oak', minXp: 350, color: '#059669', note: 'Unlocked at 350 XP.' },
  { id: 'redwood', species: 'Coastal Redwood', minXp: 650, color: '#047857', note: 'Unlocked at 650 XP.' },
  { id: 'cypress', species: 'Teal Cypress', minXp: 1000, color: '#0D9488', note: 'Unlocked at 1,000 XP.' },
];

function computeLevelFromXp(xp) {
  const safeXp = Math.max(0, Number(xp) || 0);
  // 200 XP per level for predictable progression
  return Math.floor(safeXp / 200) + 1;
}

function computeStreakDays(dateStrings = []) {
  if (!dateStrings.length) return 0;
  const unique = [...new Set(dateStrings)].sort().reverse();
  let streak = 1;
  for (let i = 1; i < unique.length; i++) {
    const prev = new Date(unique[i - 1] + 'T00:00:00');
    const curr = new Date(unique[i] + 'T00:00:00');
    const diffDays = Math.round((prev - curr) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      streak++;
    } else if (diffDays > 1) {
      break;
    }
  }
  return streak;
}

function computeActivityStats(activities = [], activeGoals = 0) {
  const categories = new Set();
  let ecoTransitCount = 0;
  let energyLogs = 0;
  let vegMealCount = 0;
  let wasteGreenCount = 0;
  const dateStrings = [];

  for (const a of activities) {
    categories.add(a.category || 'Transport');
    if (['bus', 'train', 'cycling', 'walking'].includes(a.type)) ecoTransitCount++;
    if (['electricity', 'electricity_renewable'].includes(a.type)) energyLogs++;
    if (['veg_meal', 'plant_based_meal'].includes(a.type)) vegMealCount++;
    if (['recycling', 'composting'].includes(a.type)) wasteGreenCount++;
    if (a.date) {
      const d = new Date(a.date);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      dateStrings.push(`${y}-${m}-${day}`);
    }
  }

  return {
    totalActivities: activities.length,
    distinctCategories: categories.size,
    ecoTransitCount,
    energyLogs,
    vegMealCount,
    wasteGreenCount,
    activeGoals,
    streakDays: computeStreakDays(dateStrings),
  };
}

function evaluateGamificationState(doc, stats) {
  const claimedBadgeIds = new Set((doc.claimedBadges || []).map((b) => b.badgeId));
  const claimedChallengeIds = new Set((doc.claimedChallenges || []).map((c) => c.challengeId));

  const badges = BADGE_CATALOG.map((b) => ({
    ...b,
    unlocked: Boolean(b.rule(stats)),
    claimed: claimedBadgeIds.has(b.id),
  })).map(({ rule, ...rest }) => rest);

  const challenges = CHALLENGE_CATALOG.map((c) => {
    const progress = Math.min(c.target, stats[c.metric] || 0);
    return {
      ...c,
      progress,
      completed: progress >= c.target,
      claimed: claimedChallengeIds.has(c.id),
    };
  });

  const unlockedSpecies = TREE_SPECIES.map((t) => ({
    ...t,
    unlocked: (doc.xp || 0) >= t.minXp,
  }));

  return {
    xp: doc.xp || 0,
    level: computeLevelFromXp(doc.xp || 0),
    nextLevelXp: computeLevelFromXp(doc.xp || 0) * 200,
    streakDays: stats.streakDays,
    displayName: doc.displayName || 'Eco Explorer',
    optInLeaderboard: Boolean(doc.optInLeaderboard),
    stats,
    badges,
    challenges,
    treeSpecies: unlockedSpecies,
    virtualTrees: doc.virtualTrees || [],
    symbolicNotice: 'Virtual trees are symbolic digital rewards to encourage sustainable habits and do not represent real tree planting or verified carbon offsets.',
  };
}

module.exports = {
  BADGE_CATALOG,
  CHALLENGE_CATALOG,
  TREE_SPECIES,
  computeLevelFromXp,
  computeStreakDays,
  computeActivityStats,
  evaluateGamificationState,
};

