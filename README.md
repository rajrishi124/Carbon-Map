# CarbonMap
### Advanced Personal Carbon Tracking & Sustainability Platform

**Tagline:** *"Map your impact. Make better choices."*

**Supporting Vision:** *Track everyday activities, understand your carbon footprint, simulate lower-emission choices, and reach practical sustainability goals.*

**HACKATHON ID:** `AZIS-FGXF58`

---

## 1. Overview

**CarbonMap** turns everyday choices — transport, electricity, food, lifestyle spending, and waste — into transparent, measurable, and actionable carbon metrics (`kg CO₂e`). It combines a deterministic, versioned backend calculation engine with modern analytics, interactive planning tools, goal tracking, optional AI coaching, and offline-friendly PWA support.

---

## 2. Final Navigation & Features

- **Dashboard (`/`)**: Three tabs — **Overview** (live clock, DP1 supportive nudge, 8 real KPI cards, Mon–Sun area chart, category donut, 7-day everyday breakdown, Eco Coach, Plant Tree card), **Carbon Analytics** (period/category filters, daily line chart, monthly comparison bar chart, 5-category donut, budget ring, 6-month activity heatmap), and **Smart Insights** (highest category, largest increase, best improvement, predicted month-end, recommended action).
- **Explore Map (`/map`)**: Interactive SVG coordinate map with **Carbon Heatmap**, **Green Locations**, **Air Quality** (explicitly distinct from CO₂e), and **Route Planner** tabs; zoom/fullscreen controls, layer filtering, search, explicit-permission geolocation, private saved locations, and location comparison.
- **Carbon Calculator (`/calculator`)**: Versioned factor registry (`v2.0.0`) across **Transportation**, **Electricity** (with regional grid overrides), **Food**, **Lifestyle**, **Waste**, and a privacy-first local **Receipt Scanner** (file type/size validation, optional browser `TextDetector` OCR, manual line-item review, no server image retention). Supports unit conversion (`km`/`mi`, `kWh`/`MWh`, `kg`/`lb`, etc.), recurring entries, DP2 absurd-input rejection, and offline queueing.
- **What-If Simulator (`/simulator`)**: **Create Scenario**, **Compare Scenarios**, and **Saved Scenarios** tabs. Uses sequential/multiplicative emission pools to prevent double-counting overlapping levers (remote work, EVs, transit, cycling, efficiency, solar, plant-rich meals, food waste, shopping, recycling). Converts any saved scenario directly into a monthly goal.
- **AI Carbon Advisor (`/advisor`)**: Offline rule-based recommendation engine (save, mark done, convert to goal) plus an optional consent-gated **Conversational Assistant** powered by Google Gemini (API key kept strictly server-side).
- **Goals & Budgets (`/goals`)**: Daily, weekly, monthly, annual, and category-specific budgets with progress rings, exhaustion date projections, complete/archive/delete actions, and deduplicated threshold alerts at `50%`, `75%`, `90%`, and `100%`.
- **Green Challenges (`/challenges`)**: **Challenges**, **Achievements**, **Virtual Forest** (symbolic SVG rewards — explicitly not real tree planting or offsets), and opt-in **Leaderboard** with duplicate-claim protection.
- **Activity History (`/history`)**: Search, category/type/date filters (`today`, `7d`, `week`, `30d`, `month`, `year`, `custom`), sorting, pagination, edit modal (recalculates CO₂e with preserved factor versions), and delete confirmation.
- **Reports (`/reports`)**: Weekly, monthly, annual, custom, and category-specific report previews matching dashboard data, CSV export, print-friendly PDF layout, calculation methodology/sources, and report history.
- **Notifications (`/notifications`)**: In-app alert center with unread badge, budget/spike scanning, mark read/all read, and duplicate alert prevention.
- **Settings (`/settings`)**: Optional account registration/login/logout/password reset, profile & unit/region/currency preferences, Light/Dark/System theme, privacy & AI consent toggles, JSON data export, account deletion with confirmation, and a 7-step skippable onboarding wizard.
- **Legacy routes preserved:** `/log-activity` → Carbon Calculator, `/routes` → Route Planner, `/chat` → AI Routine Chatbot.

---

## 3. Core Design Decisions

- **DP1 — The Nudge:** **Encourage + Inform + Suggest** (never shame or block logging). Exceeding the target triggers a supportive banner with actionable suggestions based on the user's highest emitting category.
- **DP2 — Absurd Input:** Unrealistic entries (e.g., `500,000 km` car trip) are rejected on both frontend and backend with HTTP `400` and clear maximum thresholds (e.g., Car `2,000 km`, Bus `1,000 km`, Flight `20,000 km`, Electricity `5,000 kWh`, Meals `50 meals`).
- **DP3 — The Week:** Strict **Monday 00:00:00 → Sunday 23:59:59 (Local Time)** ISO week cycle used consistently across queries, charts, budgets, and reports.

---

## 4. Emission Factors & Methodology

Registry Version **`2.0.0`** — see [EMISSION_FACTORS.md](EMISSION_FACTORS.md) for full details.

$$\text{Emissions (kg CO}_2\text{e)} = \text{Activity Quantity (base unit)} \times \text{Applicable Emission Factor}$$

- **`legacy-baseline` factors** (exact match to original CarbonMap specification):
  - Car: `0.20 kg/km`, Bike/Motorcycle: `0.10 kg/km`, Bus: `0.08 kg/km`, Train/Metro: `0.04 kg/km`, Flight: `0.25 kg/km`
  - Electricity: `0.80 kg/kWh`, LPG: `3.00 kg/kg`, Wood: `1.80 kg/kg`, Coal: `2.40 kg/kg`
  - Vegetarian Meal: `1.00 kg/meal`, Non-Vegetarian Meal: `2.50 kg/meal`
- **`reference-estimate` factors**: Extended transport (petrol/diesel/EV/cycling/walking), regional electricity grids (`IN`, `US`, `UK`, `EU`, `RENEWABLE`), food (`plant_based_meal`, `meat_beef`, `dairy`, `food_waste`), spend-based lifestyle screening estimates (`shopping`, `clothing`, `electronics`, `household`), and waste (`general_waste`, `recycling`, `composting`). Clearly labeled with source org, publication year, boundary, and uncertainty notes.

---

## 5. Technology Stack & Architecture

- **Frontend:** React 18, Vite 6 (route-based `React.lazy` code splitting), Tailwind CSS 3.4 (`darkMode: 'class'`), React Router 6, Recharts 2, Lucide React
- **Backend:** Node.js, Express 4, Mongoose 8, Helmet 8, CORS, built-in `crypto` auth (`scrypt` + HMAC-SHA256), sliding-window rate limiter
- **Database:** MongoDB Atlas (with automatic `mongodb-memory-server` fallback for local development when `MONGODB_URI` is empty)
- **PWA & Offline:** Web App Manifest, SVG icon, `offline.html`, service worker (`sw.js` caches static shell only — never private `/api/` responses), and user-scoped offline activity queue with `clientSyncId` deduplication
- **AI Integration:** Google Gemini API (server-side only, consent-gated) with offline deterministic fallbacks

See [ARCHITECTURE.md](ARCHITECTURE.md) for full architecture notes.

---

## 6. Authentication Notice (Guest-First Mode)

> **Authentication is optional.** Graders and new visitors can use the entire platform immediately without creating an account (`userId: null` guest scope). Signing up in **Settings** creates a private account (`scrypt` password hashing + HMAC-signed Bearer token) with isolated data ownership, full JSON export, and account deletion.

---

## 7. Quick Start

### Prerequisites
- Node.js 18+
- npm 9+

### Install & Run
```bash
# 1. Copy .env.example to .env and configure values (optional for local in-memory mode)
# 2. Install server & client dependencies
npm run install:all

# 3. Run all automated unit tests (calculator, routes, chat, platform)
npm test

# 4. Start backend API (http://localhost:5000)
npm run start:server

# 5. Start frontend dev server (http://localhost:5173, proxies /api -> :5000)
npm run dev:client

# Or build & preview production frontend (http://localhost:4173)
npm --prefix client run build
npm --prefix client run preview -- --port 4173
```

---

## 8. Environment Variables

See [.env.example](.env.example):

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | Backend server port | `5000` |
| `NODE_ENV` | Runtime mode (`development` / `production`) | `development` |
| `CLIENT_URL` | Allowed frontend origin for CORS | `http://localhost:5173` (plus `4173` allowed) |
| `MONGODB_URI` | MongoDB connection string | In-Memory DB (if empty) |
| `AUTH_SECRET` | Secret for HMAC auth tokens (min 32 chars in prod) | Ephemeral dev fallback |
| `AI_API_KEY` | (Optional) Google Gemini API key | Offline rule-based fallback |
| `ROUTING_API_KEY` | (Optional) External routing API key | Manual distance mode |
| `AIR_QUALITY_API_KEY` | (Optional) External AQI API key | Honest unavailable state |
| `VITE_API_URL` | Frontend API URL (in `client/.env`) | `/api` (Vite proxy) |

---

## 9. REST API Summary

Full endpoint reference: [API_DOCUMENTATION.md](API_DOCUMENTATION.md)

| Area | Base Path | Key Capabilities |
| :--- | :--- | :--- |
| Health | `/api/health` | Service status & timestamp |
| Auth & Profile | `/api/auth` | Register, login, profile, reset, JSON export, delete account |
| Factors | `/api/emission-factors` | Registry `v2.0.0`, unit conversion, calculation preview |
| Activities | `/api/activities` | CRUD, edit recalculation, search, filters, sorting, pagination |
| Dashboard | `/api/dashboard` | Live Mon–Sun summary + `/analytics` period & heatmap data |
| Targets & Goals | `/api/target`, `/api/goals` | Daily/weekly/monthly/annual/category goals & threshold alerts |
| Simulator | `/api/simulations` | Presets, actual/manual baseline, calculate, save, convert to goal |
| Advisor & AI | `/api/advisor`, `/api/ai` | Rule-based recommendations, Eco Coach, Gemini routine chat |
| Challenges | `/api/gamification` | XP, levels, badges, challenges, symbolic Virtual Forest, leaderboard |
| Map & Routes | `/api/locations`, `/api/routes` | Reference layers, saved locations, AQI status, route comparison/saving |
| Notifications | `/api/notifications` | Alerts, emission spike checks, mark read/all read |
| Reports | `/api/reports` | Preview generation, CSV export, report history |
| Demo | `/api/demo` | Seed/clear demo data |

---

## 10. Documentation Index

- [FEATURES.md](FEATURES.md) — Complete feature & navigation breakdown
- [ARCHITECTURE.md](ARCHITECTURE.md) — System design, PWA, and privacy model
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) — Full REST endpoint reference
- [EMISSION_FACTORS.md](EMISSION_FACTORS.md) — Factor registry `v2.0.0` & methodology
- [SETUP.md](SETUP.md) — Local development & build guide
- [DEPLOYMENT.md](DEPLOYMENT.md) — Production security & hosting checklist
- [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) — Phase 0–18 analysis & completed checklist
- [DECISIONS.md](DECISIONS.md) — Hackathon decision points (DP1–DP3)

---

## 11. Known Limitations & Honest Notes

- **External APIs:** Live street map tiles, live routing, and live AQI stations require external API keys (`ROUTING_API_KEY`, `AIR_QUALITY_API_KEY`). Without them, CarbonMap uses an offline SVG coordinate grid, illustrative reference layers, manual distance comparison, and explicit unavailable states rather than fabricating live readings.
- **Receipt OCR:** Uses the browser's local `TextDetector` API when available, with manual line-item review fallback. Spend-based estimates are less precise than product-specific weights; images are never uploaded or stored.
- **Virtual Forest:** Virtual trees are symbolic digital rewards — they do not represent real tree planting or verified carbon offsets.
- **Security:** Never commit `.env` or put secret keys inside `client/`. Always set a strong `AUTH_SECRET` and `NODE_ENV=production` when deploying.
