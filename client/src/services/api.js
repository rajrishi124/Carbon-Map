/**
 * Centralized API client for CarbonMap.
 * Supports configurable VITE_API_URL for production deployment
 * and defaults to relative '/api' proxy in local development.
 * Automatically attaches optional Bearer token for authenticated users.
 */

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  let token = '';
  try {
    token = localStorage.getItem('carbonmap_token') || '';
  } catch {
    token = '';
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = { ...options, headers };

  try {
    const res = await fetch(url, config);
    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    let data = null;

    if (isJson) {
      data = await res.json();
    } else {
      const text = await res.text();
      if (!res.ok) {
        const error = new Error(
          `Server returned status ${res.status} (${res.statusText || 'Unexpected response'}). Make sure the API server is running.`
        );
        error.status = res.status;
        throw error;
      }
      throw new Error(
        text.trim().startsWith('<')
          ? 'Received HTML instead of JSON from the API. Check your API URL or backend server.'
          : 'Unexpected non-JSON response received from the API.'
      );
    }

    if (!res.ok) {
      const error = new Error(data?.message || `Request failed with status ${res.status}`);
      error.status = res.status;
      error.isAbsurdInput = data?.isAbsurdInput || false;
      error.maxThreshold = data?.maxThreshold;
      error.unit = data?.unit;
      throw error;
    }

    return data;
  } catch (err) {
    console.error(`API Error on [${options.method || 'GET'}] ${endpoint}:`, err);
    throw err;
  }
}

export const api = {
  baseUrl: BASE_URL,

  // Health
  getHealth: () => request('/health'),

  // Auth & Profile (Optional — guest mode works without signing in)
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getMe: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  requestPasswordReset: (email) => request('/auth/reset-request', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (payload) => request('/auth/reset', { method: 'POST', body: JSON.stringify(payload) }),
  exportAccountData: () => request('/auth/export'),
  deleteAccount: () => request('/auth/account', { method: 'DELETE' }),

  // Emission Factors Registry
  getEmissionFactors: (category = 'All') =>
    request(`/emission-factors${category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : ''}`),
  convertUnit: (payload) => request('/emission-factors/convert', { method: 'POST', body: JSON.stringify(payload) }),
  previewCarbon: (payload) => request('/emission-factors/preview', { method: 'POST', body: JSON.stringify(payload) }),

  // Dashboard & Analytics
  getDashboard: () => request('/dashboard'),
  getAnalytics: (params = {}) => {
    const q = new URLSearchParams();
    if (params.period) q.append('period', params.period);
    if (params.startDate) q.append('startDate', params.startDate);
    if (params.endDate) q.append('endDate', params.endDate);
    if (params.category && params.category !== 'All') q.append('category', params.category);
    const qs = q.toString();
    return request(`/dashboard/analytics${qs ? `?${qs}` : ''}`);
  },

  // Activities
  getActivities: (params = {}) => {
    const query = new URLSearchParams();
    if (params.type && params.type !== 'all') query.append('type', params.type);
    if (params.category && params.category !== 'all' && params.category !== 'All') query.append('category', params.category);
    if (params.period) query.append('period', params.period);
    if (params.startDate) query.append('startDate', params.startDate);
    if (params.endDate) query.append('endDate', params.endDate);
    if (params.search) query.append('search', params.search);
    if (params.sort) query.append('sort', params.sort);
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));
    const qs = query.toString();
    return request(`/activities${qs ? `?${qs}` : ''}`);
  },
  getActivity: (id) => request(`/activities/${id}`),
  createActivity: (payload) => request('/activities', { method: 'POST', body: JSON.stringify(payload) }),
  updateActivity: (id, payload) => request(`/activities/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteActivity: (id) => request(`/activities/${id}`, { method: 'DELETE' }),

  // Target & Limits
  getTarget: () => request('/target'),
  updateTarget: (targetData) => {
    const body = typeof targetData === 'object' ? targetData : { weeklyTarget: targetData };
    return request('/target', { method: 'PUT', body: JSON.stringify(body) });
  },

  // Goals & Budgets
  getGoals: (status = 'all') => request(`/goals?status=${encodeURIComponent(status)}`),
  createGoal: (payload) => request('/goals', { method: 'POST', body: JSON.stringify(payload) }),
  updateGoal: (id, payload) => request(`/goals/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteGoal: (id) => request(`/goals/${id}`, { method: 'DELETE' }),

  // What-If Simulator
  getSimulationPresets: () => request('/simulations/presets'),
  getSimulationBaseline: () => request('/simulations/baseline'),
  calculateSimulation: (payload) => request('/simulations/calculate', { method: 'POST', body: JSON.stringify(payload) }),
  getSimulations: () => request('/simulations'),
  saveSimulation: (payload) => request('/simulations', { method: 'POST', body: JSON.stringify(payload) }),
  convertSimulationToGoal: (id) => request(`/simulations/${id}/to-goal`, { method: 'POST' }),
  deleteSimulation: (id) => request(`/simulations/${id}`, { method: 'DELETE' }),

  // AI Carbon Advisor & Chat
  getAdvisorRecommendations: () => request('/advisor/recommendations'),
  updateRecommendationStatus: (id, status) =>
    request(`/advisor/recommendations/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  convertRecommendationToGoal: (id) => request(`/advisor/recommendations/${id}/to-goal`, { method: 'POST' }),
  getEcoCoach: () => request('/ai/eco-coach', { method: 'POST' }),
  getChatStatus: () => request('/ai/status'),
  sendChatMessage: (payload) => request('/ai/chat', { method: 'POST', body: JSON.stringify(payload) }),

  // Gamification & Virtual Forest
  getGamification: () => request('/gamification'),
  claimBadge: (badgeId) => request('/gamification/claim-badge', { method: 'POST', body: JSON.stringify({ badgeId }) }),
  claimChallenge: (challengeId) => request('/gamification/claim-challenge', { method: 'POST', body: JSON.stringify({ challengeId }) }),
  plantVirtualTree: (speciesId) => request('/gamification/plant-virtual-tree', { method: 'POST', body: JSON.stringify({ speciesId }) }),
  updateGamificationPrefs: (payload) => request('/gamification/preferences', { method: 'PUT', body: JSON.stringify(payload) }),
  getLeaderboard: () => request('/gamification/leaderboard'),

  // Explore Map & Locations
  getMapLayers: (category = 'All') => request(`/locations/layers?category=${encodeURIComponent(category)}`),
  getAirQuality: () => request('/locations/air-quality'),
  getSavedLocations: () => request('/locations'),
  saveLocation: (payload) => request('/locations', { method: 'POST', body: JSON.stringify(payload) }),
  deleteLocation: (id) => request(`/locations/${id}`, { method: 'DELETE' }),

  // Eco Routes & Saved Routes
  getRoutePresets: () => request('/routes/presets'),
  calculateRoute: (payload) => request('/routes/calculate', { method: 'POST', body: JSON.stringify(payload) }),
  getSavedRoutes: () => request('/routes/saved'),
  saveRoute: (payload) => request('/routes/saved', { method: 'POST', body: JSON.stringify(payload) }),
  deleteSavedRoute: (id) => request(`/routes/saved/${id}`, { method: 'DELETE' }),

  // Notifications
  getNotifications: (unreadOnly = false) => request(`/notifications${unreadOnly ? '?unreadOnly=true' : ''}`),
  generateNotificationInsights: () => request('/notifications/generate-insights', { method: 'POST' }),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PUT' }),
  deleteNotification: (id) => request(`/notifications/${id}`, { method: 'DELETE' }),

  // Reports
  generateReport: (payload) => request('/reports/generate', { method: 'POST', body: JSON.stringify(payload) }),
  getReportHistory: () => request('/reports/history'),
  getReportCsvUrl: (params = {}) => {
    const q = new URLSearchParams(params);
    return `${BASE_URL}/reports/export/csv?${q.toString()}`;
  },

  // Demo Data
  seedDemoData: (force = false) => request(`/demo/seed${force ? '?force=true' : ''}`, { method: 'POST' }),
  clearActivities: () => request('/demo/clear', { method: 'DELETE' }),
};
