const assert = require('assert');
const { convertUnit, FACTOR_REGISTRY_VERSION } = require('../config/emissionFactors');
const { calculateCarbon } = require('../services/carbonCalculator');
const { runWhatIfSimulation } = require('../services/simulationService');
const { generateRuleBasedRecommendations } = require('../services/advisorService');
const {
  computeLevelFromXp,
  computeStreakDays,
  computeActivityStats,
  evaluateGamificationState,
} = require('../services/gamificationService');
const { hashPassword, verifyPassword, signToken, verifyToken } = require('../middleware/auth');

console.log('--- RUNNING CARBONMAP PLATFORM UNIT TESTS ---');

// 1. Unit conversions
const miToKm = convertUnit(10, 'mi', 'km');
assert(Math.abs(miToKm.value - 16.0934) < 0.01, '10 mi should be ~16.0934 km');
assert.strictEqual(miToKm.converted, true);

const mwhToKwh = convertUnit(1.5, 'MWh', 'kWh');
assert.strictEqual(mwhToKwh.value, 1500);

const lbToKg = convertUnit(2.20462, 'lb', 'kg');
assert(Math.abs(lbToKg.value - 1) < 0.01);

assert.throws(() => convertUnit(10, 'km', 'kWh'), /Unsupported unit conversion/);
console.log('✓ Unit conversions passed');

// 2. Extended factors & versioning
const ev = calculateCarbon('electric_car', 100);
assert.strictEqual(ev.co2, 6.0);
assert.strictEqual(ev.factorVersion, FACTOR_REGISTRY_VERSION);
assert.strictEqual(ev.factorStatus, 'reference-estimate');

const cyc = calculateCarbon('cycling', 25);
assert.strictEqual(cyc.co2, 0);

const usElec = calculateCarbon('electricity', 10, { region: 'US' });
assert.strictEqual(usElec.co2, 3.9);
assert.strictEqual(usElec.region, 'US');

const convCalc = calculateCarbon('car', 10, { unit: 'mi' });
assert(Math.abs(convCalc.co2 - 3.22) < 0.02);
assert.strictEqual(convCalc.wasConverted, true);

const waste = calculateCarbon('recycling', 10);
assert.strictEqual(waste.co2, 0.5);
console.log('✓ Extended factors, regional grid, conversion & versioning passed');

// 3. What-If simulation engine (anti-double-counting & zero baseline)
const sim = runWhatIfSimulation(
  { transportKg: 100, electricityKg: 80, foodKg: 50, lifestyleKg: 20, wasteKg: 10 },
  { remoteWorkDays: 2, cycleWalkPct: 60, publicTransitPct: 60, switchToEvPct: 60, electricityReductionPct: 20, solarOffsetPct: 50 }
);
assert(sim.projectedMonthlyKg > 0 && sim.projectedMonthlyKg < 260, 'Projected must stay positive and below baseline');
assert.strictEqual(
  Number((sim.projectedMonthlyKg + sim.monthlyReductionKg).toFixed(2)),
  260,
  'Baseline must equal projected + reduction'
);
assert(sim.percentImprovement > 0 && sim.percentImprovement < 100);

const zeroSim = runWhatIfSimulation({}, { remoteWorkDays: 5, solarOffsetPct: 100 });
assert.strictEqual(zeroSim.projectedMonthlyKg, 0);
assert.strictEqual(zeroSim.percentImprovement, 0);
console.log('✓ What-If simulation & anti-double-counting passed');

// 4. Rule-based advisor
const emptyRecs = generateRuleBasedRecommendations({ categoryTotals: {}, summary: { monthlyEmissionsKg: 0 } });
assert(emptyRecs.length >= 2, 'Empty user should still get starter recommendations');

const fullRecs = generateRuleBasedRecommendations({
  categoryTotals: { Transport: 80, Electricity: 40, Food: 30, Lifestyle: 20, Waste: 10 },
  summary: { monthlyEmissionsKg: 180 },
});
assert.strictEqual(fullRecs.length, 5);
assert.strictEqual(fullRecs.find((r) => r.category === 'Transport').priority, 'High');
console.log('✓ Rule-based Carbon Advisor passed');

// 5. Gamification engine
assert.strictEqual(computeLevelFromXp(0), 1);
assert.strictEqual(computeLevelFromXp(250), 2);
assert.strictEqual(computeStreakDays(['2026-12-25', '2026-12-24', '2026-12-23', '2026-12-20']), 3);

const stats = computeActivityStats(
  [
    { type: 'bus', category: 'Transport', date: '2026-12-25' },
    { type: 'train', category: 'Transport', date: '2026-12-24' },
    { type: 'cycling', category: 'Transport', date: '2026-12-23' },
    { type: 'recycling', category: 'Waste', date: '2026-12-25' },
    { type: 'veg_meal', category: 'Food', date: '2026-12-25' },
  ],
  1
);
const gState = evaluateGamificationState({ xp: 200, claimedBadges: [], claimedChallenges: [], virtualTrees: [] }, stats);
assert(gState.badges.find((b) => b.id === 'transit-champ').unlocked === true);
assert(gState.challenges.find((c) => c.id === 'log-3-transit').completed === true);
assert(gState.symbolicNotice.includes('NOT') || gState.symbolicNotice.includes('do not represent'));
console.log('✓ Gamification & Virtual Forest symbolic logic passed');

// 6. Auth hashing & HMAC token security
const { hash, salt } = hashPassword('StrongPass!123');
assert.strictEqual(verifyPassword('StrongPass!123', hash, salt), true);
assert.strictEqual(verifyPassword('WrongPass', hash, salt), false);

const token = signToken({ userId: 'abc123', email: 'test@example.com' }, 60);
const decoded = verifyToken(token);
assert.strictEqual(decoded.userId, 'abc123');
assert.strictEqual(verifyToken(token + 'tampered'), null);
console.log('✓ Auth hashing & HMAC token signing passed');

console.log('--- ALL PLATFORM UNIT TESTS PASSED 100% ---');

