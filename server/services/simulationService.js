/**
 * Deterministic "What-If" Carbon Simulation Engine.
 * Avoids double-counting overlapping emission reductions by applying reductions
 * sequentially/multiplicatively to each remaining category pool.
 */

const CATEGORY_DEFAULT_BASELINE = {
  transportKg: 0,
  electricityKg: 0,
  foodKg: 0,
  lifestyleKg: 0,
  wasteKg: 0,
};

function clamp(num, min, max) {
  const n = Number(num);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function round2(n) {
  return Number((Number(n) || 0).toFixed(2));
}

/**
 * Pure simulation calculator.
 * @param {object} baseline - { transportKg, electricityKg, foodKg, lifestyleKg, wasteKg } (monthly kg CO2e)
 * @param {object} adjustments - slider/toggle values
 */
function runWhatIfSimulation(baseline = {}, adjustments = {}) {
  const b = {
    transportKg: Math.max(0, Number(baseline.transportKg) || 0),
    electricityKg: Math.max(0, Number(baseline.electricityKg) || 0),
    foodKg: Math.max(0, Number(baseline.foodKg) || 0),
    lifestyleKg: Math.max(0, Number(baseline.lifestyleKg) || 0),
    wasteKg: Math.max(0, Number(baseline.wasteKg) || 0),
  };

  const currentMonthlyTotal = round2(
    b.transportKg + b.electricityKg + b.foodKg + b.lifestyleKg + b.wasteKg
  );

  // Extract & clamp controls
  const remoteWorkDays = clamp(adjustments.remoteWorkDays || 0, 0, 5); // days per week (out of 5)
  const evSharePct = clamp(adjustments.switchToEvPct || 0, 0, 100); // % of remaining driving -> EV (70% lower operational)
  const transitSharePct = clamp(adjustments.publicTransitPct || 0, 0, 100); // % of remaining -> transit (65% lower)
  const cycleWalkPct = clamp(adjustments.cycleWalkPct || 0, 0, 100); // % of remaining -> cycling/walking (100% lower)
  const electricityCutPct = clamp(adjustments.electricityReductionPct || 0, 0, 80); // efficiency / thermostat
  const solarPanelOffsetPct = clamp(adjustments.solarOffsetPct || 0, 0, 100); // solar % of remaining grid use
  const meatReductionPct = clamp(adjustments.meatReductionPct || 0, 0, 100); // swaps ~60% emissions on meat share
  const foodWasteReductionPct = clamp(adjustments.foodWasteReductionPct || 0, 0, 100);
  const recycleIncreasePct = clamp(adjustments.recyclingIncreasePct || 0, 0, 100);
  const shoppingCutPct = clamp(adjustments.shoppingReductionPct || 0, 0, 80);

  const breakdown = [];
  let financialSavingsMonthlyUsd = 0;
  let implementationCostUsd = 0;

  // 1) TRANSPORT — sequential pools prevent double counting!
  // Step 1a: Assume ~70% of personal transport is work commute; remote work trims that fraction proportionally.
  let remainingTransport = b.transportKg;
  const commuteShare = 0.70;
  if (remoteWorkDays > 0 && remainingTransport > 0) {
    const cut = remainingTransport * commuteShare * (remoteWorkDays / 5);
    remainingTransport -= cut;
    financialSavingsMonthlyUsd += cut * 0.45; // rough fuel savings $/kg saved
    breakdown.push({
      lever: `Remote work (${remoteWorkDays} day${remoteWorkDays > 1 ? 's' : ''}/wk)`,
      category: 'Transport',
      monthlySavingsKg: round2(cut),
      monthlyFinancialUsd: round2(cut * 0.45),
    });
  }

  // Step 1b: Normalize mode-shift shares on remaining trips so sum never exceeds 100%
  const rawModeSum = cycleWalkPct + transitSharePct + evSharePct;
  const norm = rawModeSum > 100 ? 100 / rawModeSum : 1;
  const effCycle = (cycleWalkPct * norm) / 100;
  const effTransit = (transitSharePct * norm) / 100;
  const effEv = (evSharePct * norm) / 100;

  if (effCycle > 0 && remainingTransport > 0) {
    const cut = remainingTransport * effCycle * 1.0; // zero operational tailpipe
    financialSavingsMonthlyUsd += cut * 0.45;
    implementationCostUsd += 250; // illustrative bike/gear estimate
    breakdown.push({
      lever: `Cycling / walking (${Math.round(effCycle * 100)}% of remaining trips)`,
      category: 'Transport',
      monthlySavingsKg: round2(cut),
      monthlyFinancialUsd: round2(cut * 0.45),
    });
    remainingTransport -= cut;
  }

  if (effTransit > 0 && remainingTransport > 0) {
    // Remaining share after cycling allocation
    const cut = b.transportKg > 0 ? Math.min(remainingTransport, remainingTransport * effTransit * 0.65) : 0;
    financialSavingsMonthlyUsd += cut * 0.25;
    breakdown.push({
      lever: `Public transit (${Math.round(effTransit * 100)}% of remaining trips)`,
      category: 'Transport',
      monthlySavingsKg: round2(cut),
      monthlyFinancialUsd: round2(cut * 0.25),
    });
    remainingTransport -= cut;
  }

  if (effEv > 0 && remainingTransport > 0) {
    const cut = Math.min(remainingTransport, remainingTransport * effEv * 0.70); // 0.20 -> 0.06 kg/km
    financialSavingsMonthlyUsd += cut * 0.30;
    implementationCostUsd += 8000; // illustrative incremental EV upgrade cost delta
    breakdown.push({
      lever: `Electric vehicle shift (${Math.round(effEv * 100)}% of remaining driving)`,
      category: 'Transport',
      monthlySavingsKg: round2(cut),
      monthlyFinancialUsd: round2(cut * 0.30),
    });
    remainingTransport -= cut;
  }

  // 2) ELECTRICITY — efficiency first, then solar on remaining grid kWh
  let remainingElec = b.electricityKg;
  if (electricityCutPct > 0 && remainingElec > 0) {
    const cut = remainingElec * (electricityCutPct / 100);
    remainingElec -= cut;
    financialSavingsMonthlyUsd += cut * 0.18;
    implementationCostUsd += electricityCutPct > 15 ? 300 : 50;
    breakdown.push({
      lever: `Electricity efficiency (-${electricityCutPct}%)`,
      category: 'Electricity',
      monthlySavingsKg: round2(cut),
      monthlyFinancialUsd: round2(cut * 0.18),
    });
  }
  if (solarPanelOffsetPct > 0 && remainingElec > 0) {
    // Solar still has ~5% lifecycle factor (0.04 vs 0.80)
    const cut = remainingElec * (solarPanelOffsetPct / 100) * 0.95;
    remainingElec -= cut;
    financialSavingsMonthlyUsd += cut * 0.18;
    implementationCostUsd += Math.round((solarPanelOffsetPct / 100) * 6000);
    breakdown.push({
      lever: `Rooftop solar (${solarPanelOffsetPct}% of remaining demand)`,
      category: 'Electricity',
      monthlySavingsKg: round2(cut),
      monthlyFinancialUsd: round2(cut * 0.18),
    });
  }

  // 3) FOOD — meat swap first (capped at 45% of food emissions), then food waste reduction
  let remainingFood = b.foodKg;
  if (meatReductionPct > 0 && remainingFood > 0) {
    const cut = remainingFood * 0.45 * (meatReductionPct / 100);
    remainingFood -= cut;
    financialSavingsMonthlyUsd += cut * 0.65;
    breakdown.push({
      lever: `Plant-rich meals (${meatReductionPct}% meat swapped)`,
      category: 'Food',
      monthlySavingsKg: round2(cut),
      monthlyFinancialUsd: round2(cut * 0.65),
    });
  }
  if (foodWasteReductionPct > 0 && remainingFood > 0) {
    const cut = remainingFood * 0.22 * (foodWasteReductionPct / 100);
    remainingFood -= cut;
    financialSavingsMonthlyUsd += cut * 1.1;
    breakdown.push({
      lever: `Food waste cut (-${foodWasteReductionPct}%)`,
      category: 'Food',
      monthlySavingsKg: round2(cut),
      monthlyFinancialUsd: round2(cut * 1.1),
    });
  }

  // 4) LIFESTYLE
  let remainingLifestyle = b.lifestyleKg;
  if (shoppingCutPct > 0 && remainingLifestyle > 0) {
    const cut = remainingLifestyle * (shoppingCutPct / 100);
    remainingLifestyle -= cut;
    financialSavingsMonthlyUsd += cut * 2.1; // ~$2.1 saved per kg avoided @ ~0.48 kg/$
    breakdown.push({
      lever: `Mindful consumption (-${shoppingCutPct}%)`,
      category: 'Lifestyle',
      monthlySavingsKg: round2(cut),
      monthlyFinancialUsd: round2(cut * 2.1),
    });
  }

  // 5) WASTE
  let remainingWaste = b.wasteKg;
  if (recycleIncreasePct > 0 && remainingWaste > 0) {
    // Shifting landfill (0.58) to recycling (0.05) cuts ~91% on shifted share
    const cut = remainingWaste * (recycleIncreasePct / 100) * 0.85;
    remainingWaste -= cut;
    breakdown.push({
      lever: `Recycling & composting (+${recycleIncreasePct}%)`,
      category: 'Waste',
      monthlySavingsKg: round2(cut),
      monthlyFinancialUsd: 0,
    });
  }

  const projectedMonthlyKg = round2(
    Math.max(0, remainingTransport + remainingElec + remainingFood + remainingLifestyle + remainingWaste)
  );
  const monthlyReductionKg = round2(Math.max(0, currentMonthlyTotal - projectedMonthlyKg));
  const annualReductionKg = round2(monthlyReductionKg * 12);
  const percentImprovement =
    currentMonthlyTotal > 0 ? round2((monthlyReductionKg / currentMonthlyTotal) * 100) : 0;
  const estMonthlySavings = round2(financialSavingsMonthlyUsd);
  const estAnnualSavings = round2(estMonthlySavings * 12);
  const paybackMonths =
    implementationCostUsd > 0 && estMonthlySavings > 0
      ? Math.round(implementationCostUsd / estMonthlySavings)
      : 0;

  return {
    baseline: { ...b, monthlyTotalKg: currentMonthlyTotal },
    projected: {
      transportKg: round2(remainingTransport),
      electricityKg: round2(remainingElec),
      foodKg: round2(remainingFood),
      lifestyleKg: round2(remainingLifestyle),
      wasteKg: round2(remainingWaste),
      monthlyTotalKg: projectedMonthlyKg,
    },
    projectedMonthlyKg,
    monthlyReductionKg,
    annualReductionKg,
    percentImprovement,
    estimatedMonthlySavingsUsd: estMonthlySavings,
    estimatedAnnualSavingsUsd: estAnnualSavings,
    implementationCostUsd,
    paybackMonths,
    breakdown,
    assumptions: [
      'Overlapping levers are applied sequentially to the remaining emission pool to prevent double-counting.',
      'Mode-shift percentages (cycling + transit + EV) are normalized if their sum exceeds 100%.',
      'Financial savings and implementation costs are illustrative screening estimates in USD.',
      'Uncertainty range: ±20%–35% depending on local fuel prices, electricity tariffs, and grid intensity.',
    ],
  };
}

const SCENARIO_PRESETS = [
  {
    id: 'commuter-shift',
    name: 'Smart Commuter',
    description: '2 remote work days/week + 50% public transit on remaining trips',
    adjustments: { remoteWorkDays: 2, publicTransitPct: 50, cycleWalkPct: 10 },
  },
  {
    id: 'home-green',
    name: 'Solar & Efficient Home',
    description: '20% electricity efficiency + 70% rooftop solar offset',
    adjustments: { electricityReductionPct: 20, solarOffsetPct: 70 },
  },
  {
    id: 'low-carbon-diet',
    name: 'Climate-Smart Kitchen',
    description: '60% meat swapped to plant-based + 50% less food waste + recycling',
    adjustments: { meatReductionPct: 60, foodWasteReductionPct: 50, recyclingIncreasePct: 60 },
  },
  {
    id: 'all-in-2030',
    name: 'Net-Zero Sprinter',
    description: 'Combined transport, home solar, diet, mindful shopping & recycling shifts',
    adjustments: {
      remoteWorkDays: 2,
      switchToEvPct: 50,
      publicTransitPct: 30,
      cycleWalkPct: 20,
      electricityReductionPct: 20,
      solarOffsetPct: 60,
      meatReductionPct: 70,
      foodWasteReductionPct: 60,
      shoppingReductionPct: 25,
      recyclingIncreasePct: 80,
    },
  },
];

module.exports = {
  runWhatIfSimulation,
  SCENARIO_PRESETS,
  CATEGORY_DEFAULT_BASELINE,
};

