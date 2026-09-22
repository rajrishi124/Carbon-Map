const express = require('express');
const router = express.Router();
const { getDashboardData } = require('../services/dashboardService');
const { getEcoCoachAdvice } = require('../services/ecoCoachService');
const { askRoutineChatbot, getRoutineContext } = require('../services/chatService');

/**
 * GET /api/ai/status
 * Returns the operational status of the Gemini AI integration.
 */
router.get('/status', (req, res) => {
  const apiKey = process.env.AI_API_KEY || process.env.GEMINI_API_KEY;
  const hasApiKey = Boolean(apiKey && apiKey.trim() !== '' && apiKey !== 'your_ai_api_key');

  res.json({
    success: true,
    data: {
      hasApiKey,
      primaryModel: 'Google Gemini 3.5 Flash',
      provider: 'Google Gemini API',
      status: hasApiKey ? 'active' : 'fallback',
    },
  });
});

/**
 * POST /api/ai/chat
 * Multi-turn chat assistant for daily routine questions powered by Gemini.
 * Injects user's real-time MongoDB context (Mon-Sun emissions, daily/weekly limits).
 */
router.post('/chat', async (req, res, next) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string' || message.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Message cannot be empty.',
      });
    }

    const chatResponse = await askRoutineChatbot({
      message: message.trim(),
      history: Array.isArray(history) ? history : [],
    });

    res.json({
      success: true,
      data: chatResponse,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/eco-coach
 * Analyzes the user's current week activity metrics and returns personalized suggestions.
 * Uses AI if AI_API_KEY is configured, or deterministic intelligent fallback.
 */
router.post('/eco-coach', async (req, res, next) => {
  try {
    const dashboardData = await getDashboardData();
    const coachAdvice = await getEcoCoachAdvice(dashboardData);

    res.json({
      success: true,
      data: coachAdvice,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

