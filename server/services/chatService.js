const { getDashboardData, getWeekBounds } = require('./dashboardService');
const Activity = require('../models/Activity');
const { EMISSION_FACTORS } = require('../config/emissionFactors');

/**
 * Gathers rich, live daily routine context from MongoDB.
 */
async function getRoutineContext() {
  try {
    const dashboard = await getDashboardData();
    const { monday, sunday } = getWeekBounds();

    // Fetch this week's full activity list
    const weeklyActivities = await Activity.find({
      date: { $gte: monday, $lte: sunday },
    }).sort({ date: 1, createdAt: 1 });

    const todayStr = new Date().toISOString().split('T')[0];
    const todayActivities = weeklyActivities.filter((a) => {
      const aDate = new Date(a.date).toISOString().split('T')[0];
      return aDate === todayStr;
    });

    // Group activities by day of week
    const dayGroups = {
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
      Sunday: [],
    };

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    weeklyActivities.forEach((act) => {
      const dName = dayNames[new Date(act.date).getDay()];
      if (dayGroups[dName]) {
        dayGroups[dName].push({
          type: act.type,
          quantity: act.quantity,
          unit: act.unit,
          co2: Number(act.co2.toFixed(2)),
          note: act.note,
        });
      }
    });

    return {
      today: {
        date: todayStr,
        dayName: dashboard.weekInfo.dayName,
        totalCo2: Number(dashboard.stats.todayTotal.toFixed(2)),
        limitCo2: dashboard.stats.dailyTarget,
        remainingCo2: Number(dashboard.stats.dailyRemaining.toFixed(2)),
        isExceeded: dashboard.stats.isDailyExceeded,
        activitiesCount: todayActivities.length,
        activities: todayActivities.map((a) => ({
          type: a.type,
          quantity: a.quantity,
          unit: a.unit,
          co2: Number(a.co2.toFixed(2)),
          note: a.note,
        })),
      },
      week: {
        formattedRange: dashboard.weekInfo.formattedRange,
        weeklyTotalCo2: Number(dashboard.stats.weeklyTotal.toFixed(2)),
        weeklyTargetCo2: dashboard.stats.weeklyTarget,
        remainingCo2: Number(dashboard.stats.remaining.toFixed(2)),
        isExceeded: dashboard.stats.isExceeded,
        progressPercent: dashboard.stats.progressPercent,
        dayByDay: (dashboard.trendData || []).map((t) => ({
          day: t.fullDay || t.day || 'Day',
          co2: Number((t.co2 || 0).toFixed(2)),
          activitiesCount: t.activitiesCount || 0,
          isToday: Boolean(t.isToday),
        })),
        categoryBreakdown: dashboard.categoryBreakdown || [],
        dayActivities: dayGroups,
      },
      emissionFactors: EMISSION_FACTORS,
    };
  } catch (err) {
    console.error('Error fetching routine context for AI chat:', err);
    return null;
  }
}

/**
 * Builds the comprehensive prompt for Gemini with user's routine context.
 */
function buildSystemInstruction(context) {
  if (!context) {
    return 'You are CarbonMap AI, a helpful and knowledgeable daily routine carbon coach. Provide encouraging, scientifically grounded advice on personal carbon footprints.';
  }

  const { today, week } = context;

  const todaySummary = today.activities.length > 0
    ? today.activities.map((a) => `• ${a.quantity} ${a.unit} ${a.type} (${a.co2} kg CO₂) ${a.note ? `[${a.note}]` : ''}`).join('\n')
    : 'No activities logged yet today.';

  const dayByDaySummary = week.dayByDay
    .map((d) => `• ${d.day}: ${d.co2} kg CO₂ (${d.activitiesCount} activities)${d.isToday ? ' [TODAY]' : ''}`)
    .join('\n');

  const categoriesSummary = week.categoryBreakdown
    .map((c) => `• ${c.name}: ${c.value.toFixed(2)} kg CO₂`)
    .join('\n');

  return `You are CarbonMap's AI Daily Routine Assistant — an empathetic, climate-smart coach dedicated to helping the user track, understand, and reduce their carbon footprint in their everyday routines (commutes, cooking, home electricity, meals, and lifestyle).

USER'S LIVE DAILY ROUTINE CONTEXT (from CarbonMap database):
==================================================
Today's Date: ${today.date} (${today.dayName})
Today's Carbon: ${today.totalCo2} kg CO₂e / Daily Limit: ${today.limitCo2} kg CO₂e
Daily Status: ${today.isExceeded ? 'EXCEEDED daily limit' : `${today.remainingCo2} kg remaining under today's limit`}
Today's Logged Activities:
${todaySummary}

Current Weekly Window: ${week.formattedRange} (Monday–Sunday cycle)
Weekly Total: ${week.weeklyTotalCo2} kg CO₂e / Weekly Target: ${week.weeklyTargetCo2} kg CO₂e (${week.progressPercent}% used)
Weekly Status: ${week.isExceeded ? 'EXCEEDED weekly target' : `${week.remainingCo2} kg remaining`}

Day-by-Day Emissions This Week:
${dayByDaySummary}

Category Emissions This Week:
${categoriesSummary}

OFFICIAL CARBONMAP EMISSION FACTORS:
• Car: 0.20 kg CO₂e/km
• Bike/Motorcycle: 0.10 kg CO₂e/km
• Bus: 0.08 kg CO₂e/km
• Train/Metro: 0.04 kg CO₂e/km
• Flight: 0.25 kg CO₂e/km
• Electricity: 0.80 kg CO₂e/kWh
• LPG (cooking gas): 3.00 kg CO₂e/kg
• Wood/Firewood: 1.80 kg CO₂e/kg
• Coal: 2.40 kg CO₂e/kg
• Vegetarian Meal: 1.00 kg CO₂e/meal
• Non-Vegetarian Meal: 2.50 kg CO₂e/meal

GUIDELINES FOR YOUR RESPONSES:
1. When the user asks about their daily routine (e.g. "How is my routine today?", "What did I emit on Monday?", "What is my highest emission?"), CITE their exact real data from above!
2. When the user asks "what if" or routine optimization questions (e.g. "What if I switch from car to metro?", "How can I reduce cooking gas?"), calculate the EXACT carbon shaved using the official factors (e.g. switching a 15 km car commute to Metro saves: 15 × 0.20 = 3.00 kg vs 15 × 0.04 = 0.60 kg -> 2.40 kg CO₂e saved / 80% reduction).
3. Tone: Encouraging, supportive, clear, and pragmatic. Never guilt-trip or shame the user.
4. Formatting: Use neat Markdown with bold headers/metrics and concise bullet points. Avoid overly lengthy walls of text. Keep responses focused (typically 2-4 short paragraphs or structured bullets).`;
}

/**
 * Intelligent deterministic fallback if Gemini API is unreachable or key is missing.
 */
function generateFallbackReply(userMessage, context) {
  if (!context) {
    return "I am currently running in offline mode. Please check that your database connection is active to view your daily routine stats.";
  }

  const msg = userMessage.toLowerCase();
  const { today, week } = context;

  if (msg.includes('today') || msg.includes('limit') || msg.includes('how am i doing') || msg.includes('daily')) {
    return `### 📊 Today's Routine Snapshot (${today.dayName})
- **Emissions Today:** **${today.totalCo2} kg CO₂e**
- **Daily Limit:** **${today.limitCo2} kg CO₂e** (${today.isExceeded ? '⚠️ Exceeded' : `✅ ${today.remainingCo2} kg budget remaining`})
- **Activities Logged:** ${today.activitiesCount} activity records.

${today.activities.length > 0 ? `**Logged Today:**\n` + today.activities.map((a) => `• ${a.quantity} ${a.unit} ${a.type} (${a.co2} kg CO₂)`).join('\n') : `You haven't logged any activities today yet.`}

*Tip:* Keeping short commutes under 5 km on a bicycle or walking produces **0.00 kg CO₂**, instantly saving your daily allowance!`;
  }

  if (msg.includes('monday') || msg.includes('tuesday') || msg.includes('wednesday') || msg.includes('thursday') || msg.includes('friday') || msg.includes('saturday') || msg.includes('sunday')) {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const matchedDay = days.find((d) => msg.includes(d));
    const capDay = matchedDay.charAt(0).toUpperCase() + matchedDay.slice(1);
    const dayData = week.dayByDay.find((d) => d.day.toLowerCase() === matchedDay);
    const dayActs = week.dayActivities[capDay] || [];

    if (dayData) {
      let actSummary = dayActs.length > 0
        ? dayActs.map((a) => `• ${a.quantity} ${a.unit} ${a.type} (${a.co2} kg CO₂e) ${a.note ? `— *${a.note}*` : ''}`).join('\n')
        : 'No individual activities found.';

      return `### 📅 Routine Analysis for ${capDay}
- **Total Carbon Footprint:** **${dayData.co2} kg CO₂e**
- **Activities Count:** ${dayData.activitiesCount}

**Details:**
${actSummary}`;
    }
  }

  if (msg.includes('car') || msg.includes('metro') || msg.includes('train') || msg.includes('commute') || msg.includes('bus') || msg.includes('travel')) {
    return `### 🚆 Commute Routine & Carbon Shaved Analysis
Based on official CarbonMap factors:
- **Private Car:** 0.20 kg CO₂e/km
- **Metro / Train:** 0.04 kg CO₂e/km *(80% lower than car)*
- **City Bus:** 0.08 kg CO₂e/km *(60% lower than car)*
- **Motorcycle:** 0.10 kg CO₂e/km *(50% lower than car)*

*Example Savings:* On a typical **15 km commute**, switching from a car (3.00 kg) to the Metro (0.60 kg) **shaves 2.40 kg CO₂e per trip** — over 40% of your entire 5.50 kg daily limit!`;
  }

  if (msg.includes('food') || msg.includes('meal') || msg.includes('eat') || msg.includes('diet') || msg.includes('non-veg') || msg.includes('veg')) {
    return `### 🥗 Dietary Routine Insights
- **Vegetarian Meal:** ~1.00 kg CO₂e/meal
- **Non-Vegetarian Meal:** ~2.50 kg CO₂e/meal
- **Savings:** Choosing a vegetarian lunch or dinner **shaves 1.50 kg CO₂e per meal**.

*Routine Tip:* Doing a "Meatless Monday" or switching one meal a day cuts your weekly emissions by **10.5 kg CO₂e**, which easily preserves your weekly 38.50 kg target!`;
  }

  // General weekly overview
  return `### 🌿 Your Weekly Routine Overview
- **Total Week CO₂:** **${week.weeklyTotalCo2} kg CO₂e** / 38.50 kg limit
- **Budget Remaining:** **${week.remainingCo2} kg CO₂e** (${week.progressPercent}% consumed)
- **Top Sectors:**
${week.categoryBreakdown.map((c) => `  • **${c.name}:** ${c.value.toFixed(2)} kg CO₂e`).join('\n')}

Feel free to ask me questions like:
- *"How is my routine today vs my 5.5 kg limit?"*
- *"What was my highest emission on Monday?"*
- *"How much carbon do I save by taking the metro to work?"*
- *"Give me 3 routine tips to cut home electricity."*`;
}

/**
 * Sends chat message to Google Gemini API (gemini-3.5-flash with fallback).
 */
async function askRoutineChatbot({ message, history = [] }) {
  const apiKey = process.env.AI_API_KEY || process.env.GEMINI_API_KEY;
  const context = await getRoutineContext();

  if (!apiKey || apiKey.trim() === '') {
    return {
      reply: generateFallbackReply(message, context),
      model: 'Deterministic Routine Engine (No API Key in .env)',
      isAiGenerated: false,
      context,
    };
  }

  const systemInstruction = buildSystemInstruction(context);

  // Format history for Gemini API
  // history is array of { role: 'user' | 'model' | 'assistant', text: string }
  const contents = [];
  if (Array.isArray(history)) {
    history.slice(-8).forEach((item) => {
      if (item && item.text) {
        contents.push({
          role: item.role === 'user' ? 'user' : 'model',
          parts: [{ text: item.text }],
        });
      }
    });
  }

  // Add the current user query
  contents.push({
    role: 'user',
    parts: [{ text: message }],
  });

  // Candidate models in order of priority (verified 200 OK)
  const candidateModels = [
    'gemini-3-flash-preview',
    'gemini-3.5-flash',
    'gemini-3.1-flash-lite',
  ];

  for (const model of candidateModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000); // 30s timeout for LLM inference

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            topP: 0.95,
            maxOutputTokens: 800,
          },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (response.ok) {
        const data = await response.json();
        const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (replyText && replyText.trim()) {
          return {
            reply: replyText.trim(),
            model: `Google ${model}`,
            isAiGenerated: true,
            context,
          };
        }
      } else {
        const errText = await response.text();
        console.warn(`[chatService] Model ${model} returned status ${response.status}:`, errText.substring(0, 150));
      }
    } catch (err) {
      console.warn(`[chatService] Request to ${model} failed (${err.name}): ${err.message}`);
    }
  }

  // Graceful fallback if Gemini call had network timeout or model unavailability
  console.warn('[chatService] Falling back to deterministic routine engine');
  return {
    reply: generateFallbackReply(message, context),
    model: 'Deterministic Routine Engine (Fallback)',
    isAiGenerated: false,
    context,
  };
}

module.exports = {
  getRoutineContext,
  buildSystemInstruction,
  askRoutineChatbot,
  generateFallbackReply,
};
