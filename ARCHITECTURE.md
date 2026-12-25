# CarbonMap — Architecture

## Stack
- **Frontend:** React 18, Vite 6 (route-based `React.lazy` code splitting), Tailwind CSS 3.4 (`darkMode: 'class'`), React Router 6, Recharts 2, Lucide React
- **Backend:** Node.js, Express 4, Mongoose 8, Helmet 8, CORS, built-in `crypto` auth (`scrypt` + HMAC-SHA256), sliding-window rate limiter
- **Database:** MongoDB Atlas (with `mongodb-memory-server` fallback for local dev)
- **PWA:** `manifest.json`, `icon.svg`, `offline.html`, `sw.js` (static shell only; never caches `/api/` responses) + user-scoped offline activity sync queue with `clientSyncId` deduplication

## Key Design Decisions
- **Guest-first with optional auth:** Unauthenticated users work with `userId: null` records so existing zero-auth workflows keep functioning; authenticated users receive isolated data scoping via Bearer tokens.
- **Deterministic math:** All emissions, unit conversions, simulations (sequential/multiplicative pools to avoid double-counting), and gamification rewards run deterministically on the backend.
- **External API honesty:** Map layers, air quality, live routing, and browser OCR clearly disclose when external API keys or browser APIs are unavailable — no fabricated readings are shown.

