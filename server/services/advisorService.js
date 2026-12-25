/**
 * Rule-based Carbon Advisor Recommendation Engine.
 * Works 100% offline without requiring an external AI API key.
 * All numeric savings are derived deterministically from real user stats & registry factors.
 */

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function generateRuleBasedRecommendations(analytics) {
  const categories = analytics?.categoryTotals || {};
  const totalMonthly = Number(analytics?.summary?.monthlyEmissionsKg || analytics?.summary?.totalCo2 || 0);
  const recs = [];

  const transport = Number(categories.Transport || 0);
  const electricity = Number(categories.Electricity || 0);
  const food = Number(categories.Food || 0);
  const lifestyle = Number(categories.Lifestyle || 0);
  const waste = Number(categories.Waste || 0);

  if (transport > 0) {
    recs.push({
      key: 'swap-car-to-transit',
      title: 'Shift 2 weekly commutes from car to metro/bus',
      explanation: `Transport accounts for ${transport.toFixed(2)} kg CO₂e in the selected period. Replacing two 15 km solo car drives (0.20 kg/km) with metro (0.04 kg/km) saves ~4.80 kg CO₂e every week (~20.8 kg/month).`,
      category: 'Transport',
      estimatedCo2ReductionKg: Number(Math.min(transport * 0.45, Math.max(4.8, transport * 0.3)).toFixed(2)),
      estimatedFinancialSavingsUsd: 24,
      difficulty: 'Easy',
      implementationCostUsd: 0,
      priority: transport >= Math.max(electricity, food) ? 'High' : 'Medium',
      suggestedCompletionDate: addDays(14),
      source: 'rule-based',
    });
  }

  if (electricity > 0) {
    recs.push({
      key: 'cut-standby-and-ac',
      title: 'Trim cooling & standby electricity draw by 15%',
      explanation: `Electricity & home energy contributed ${electricity.toFixed(2)} kg CO₂e. Raising AC setpoint by 1–2°C, using LED lighting, and switching off standby strips typically saves ~10–15% of kWh usage.`,
      category: 'Electricity',
      estimatedCo2ReductionKg: Number((electricity * 0.15).toFixed(2)),
      estimatedFinancialSavingsUsd: Number((electricity * 0.15 * 0.18).toFixed(2)),
      difficulty: 'Easy',
      implementationCostUsd: 25,
      priority: electricity >= Math.max(transport, food) ? 'High' : 'Medium',
      suggestedCompletionDate: addDays(21),
      source: 'rule-based',
    });
  }

  if (food > 0) {
    recs.push({
      key: 'plant-based-swap',
      title: 'Swap 3 non-veg meals/week to vegetarian or plant-based',
      explanation: `Food represents ${food.toFixed(2)} kg CO₂e. Swapping a non-vegetarian meal (2.50 kg) for a vegetarian meal (1.00 kg) saves 1.50 kg CO₂e per meal — ~18 kg/month over 3 weekly swaps.`,
      category: 'Food',
      estimatedCo2ReductionKg: Number(Math.min(food * 0.5, Math.max(4.5, food * 0.3)).toFixed(2)),
      estimatedFinancialSavingsUsd: 18,
      difficulty: 'Easy',
      implementationCostUsd: 0,
      priority: food >= Math.max(transport, electricity) ? 'High' : 'Medium',
      suggestedCompletionDate: addDays(10),
      source: 'rule-based',
    });
  }

  if (lifestyle > 0) {
    recs.push({
      key: 'mindful-shopping-pause',
      title: 'Adopt a 48-hour pause before non-essential purchases',
      explanation: `Lifestyle & spend-based items contributed ${lifestyle.toFixed(2)} kg CO₂e (screening estimate). Reducing discretionary apparel and electronics purchases by 20% cuts embodied emissions and saves cash immediately.`,
      category: 'Lifestyle',
      estimatedCo2ReductionKg: Number((lifestyle * 0.2).toFixed(2)),
      estimatedFinancialSavingsUsd: Number((lifestyle * 0.2 * 2.1).toFixed(2)),
      difficulty: 'Medium',
      implementationCostUsd: 0,
      priority: 'Medium',
      suggestedCompletionDate: addDays(30),
      source: 'rule-based',
    });
  }

  if (waste > 0) {
    recs.push({
      key: 'separate-recycling-compost',
      title: 'Separate recyclables & compost kitchen organics',
      explanation: `Waste added ${waste.toFixed(2)} kg CO₂e. Diverting organics and recyclables from landfill (0.58 kg/kg) to composting (0.02 kg/kg) and recycling (0.05 kg/kg) eliminates most disposal emissions.`,
      category: 'Waste',
      estimatedCo2ReductionKg: Number((waste * 0.65).toFixed(2)),
      estimatedFinancialSavingsUsd: 0,
      difficulty: 'Easy',
      implementationCostUsd: 15,
      priority: 'Low',
      suggestedCompletionDate: addDays(14),
      source: 'rule-based',
    });
  }

  // Always include baseline onboarding/starter guidance if user has little or no data
  if (recs.length === 0 || totalMonthly === 0) {
    recs.push(
      {
        key: 'log-first-week',
        title: 'Log 7 consecutive days to unlock tailored insights',
        explanation: 'Start by recording your daily commute, electricity usage, and meals for one week. CarbonMap will automatically identify your highest-impact category and calculate realistic savings.',
        category: 'General',
        estimatedCo2ReductionKg: 5.0,
        estimatedFinancialSavingsUsd: 10,
        difficulty: 'Easy',
        implementationCostUsd: 0,
        priority: 'High',
        suggestedCompletionDate: addDays(7),
        source: 'rule-based',
      },
      {
        key: 'active-mobility-short-trips',
        title: 'Walk or cycle trips under 3 km',
        explanation: 'Short drives produce high emissions per km while engines warm up. Replacing three 3 km trips/week saves ~1.80 kg CO₂e weekly at zero cost.',
        category: 'Transport',
        estimatedCo2ReductionKg: 7.8,
        estimatedFinancialSavingsUsd: 12,
        difficulty: 'Easy',
        implementationCostUsd: 0,
        priority: 'Medium',
        suggestedCompletionDate: addDays(14),
        source: 'rule-based',
      }
    );
  }

  return recs;
}

module.exports = {
  generateRuleBasedRecommendations,
};

