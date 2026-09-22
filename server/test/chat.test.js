const {
  buildSystemInstruction,
  generateFallbackReply,
} = require('../services/chatService');

console.log('--- RUNNING AI CHATBOT SERVICE TESTS ---');

const mockContext = {
  today: {
    date: '2026-09-22',
    dayName: 'Tuesday',
    totalCo2: 3.20,
    limitCo2: 5.50,
    remainingCo2: 2.30,
    isExceeded: false,
    activitiesCount: 2,
    activities: [
      { type: 'car', quantity: 10, unit: 'km', co2: 2.00, note: 'Drive to office' },
      { type: 'veg_meal', quantity: 1, unit: 'meal', co2: 1.00, note: 'Office lunch' },
    ],
  },
  week: {
    formattedRange: 'Sep 21 – Sep 27',
    weeklyTotalCo2: 8.50,
    weeklyTargetCo2: 38.50,
    remainingCo2: 30.00,
    isExceeded: false,
    progressPercent: 22.1,
    dayByDay: [
      { day: 'Monday', co2: 5.30, activitiesCount: 3, isToday: false },
      { day: 'Tuesday', co2: 3.20, activitiesCount: 2, isToday: true },
      { day: 'Wednesday', co2: 0, activitiesCount: 0, isToday: false },
      { day: 'Thursday', co2: 0, activitiesCount: 0, isToday: false },
      { day: 'Friday', co2: 0, activitiesCount: 0, isToday: false },
      { day: 'Saturday', co2: 0, activitiesCount: 0, isToday: false },
      { day: 'Sunday', co2: 0, activitiesCount: 0, isToday: false },
    ],
    categoryBreakdown: [
      { name: 'Transport', value: 5.00 },
      { name: 'Electricity', value: 2.50 },
      { name: 'Food', value: 1.00 },
    ],
    dayActivities: {
      Monday: [
        { type: 'car', quantity: 15, unit: 'km', co2: 3.00, note: 'Morning drive' },
        { type: 'electricity', quantity: 2, unit: 'kWh', co2: 1.60, note: 'AC' },
      ],
      Tuesday: [
        { type: 'car', quantity: 10, unit: 'km', co2: 2.00, note: 'Drive to office' },
      ],
    },
  },
};

// Test 1: System prompt generation
const prompt = buildSystemInstruction(mockContext);
if (!prompt.includes('Today\'s Carbon: 3.2 kg CO₂e') || !prompt.includes('Daily Limit: 5.5 kg CO₂e')) {
  console.error('TEST 1 FAILED: Prompt missing key routine metrics');
  process.exit(1);
}
console.log('✓ TEST 1 Passed: System instruction contains real daily routine metrics');

// Test 2: Fallback query about today
const todayReply = generateFallbackReply('How is my routine today?', mockContext);
if (!todayReply.includes('3.2 kg CO₂e') || !todayReply.includes('5.5 kg CO₂e')) {
  console.error('TEST 2 FAILED: Today fallback reply missing today metrics');
  process.exit(1);
}
console.log('✓ TEST 2 Passed: Today\'s routine fallback correctly cites today\'s stats');

// Test 3: Fallback query about Monday
const mondayReply = generateFallbackReply('What did I do on Monday?', mockContext);
if (!mondayReply.includes('5.3 kg CO₂e') || !mondayReply.includes('Morning drive')) {
  console.error('TEST 3 FAILED: Monday fallback reply missing Monday activities');
  process.exit(1);
}
console.log('✓ TEST 3 Passed: Monday specific inquiry retrieves Monday logged activities');

// Test 4: Commute savings query
const commuteReply = generateFallbackReply('How much do I save with train vs car?', mockContext);
if (!commuteReply.includes('0.20') || !commuteReply.includes('0.04') || !commuteReply.includes('2.40 kg CO₂e')) {
  console.error('TEST 4 FAILED: Commute savings calculation missing factors');
  process.exit(1);
}
console.log('✓ TEST 4 Passed: Commute inquiry accurately calculates carbon shaved vs driving');

console.log('--- ALL AI CHATBOT TESTS PASSED 100% ---');
