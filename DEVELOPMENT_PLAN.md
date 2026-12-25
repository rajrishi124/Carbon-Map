# CarbonMap — Development Plan

## 1. Current Architecture (Analyzed)
- **Frontend:** React 18.3, Vite 6.4, Tailwind CSS 3.4, React Router 6.28, Recharts 2.15, Lucide React 1.16 (`client/`)
- **Backend:** Node.js, Express 4.21, Mongoose 8.9, Helmet 8, CORS (`server/`)
- **Database:** MongoDB Atlas (with `mongodb-memory-server` fallback for local dev)
- **Authentication:** Previously absent (zero-auth hackathon mode); adding optional auth with backward-compatible guest mode
- **Map Integration:** Previously absent (route planner used heuristic distance calculation only)
- **State Management:** Local React component state + centralized `client/src/services/api.js`
- **Tests:** Node `assert` scripts in `server/test/` (`calculator.test.js`, `routes.test.js`, `chat.test.js`, `e2e.test.js`)
- **Nested repo note:** `client/.git` exists; avoid modifying it.

## 2. Existing Features (Preserved)
- Dashboard with daily/weekly CO₂e KPI cards, Mon–Sun area trend chart, category donut, 7-day everyday breakdown, Eco Coach, DP1 supportive nudge, live clock
- Log Activity form with DP2 absurd-input guard (frontend & backend)
- Activity History with type & date filters and delete confirmation
- Eco Route Planner & Carbon Shaver (`routeService.js`)
- AI Routine Chatbot with Gemini integration & deterministic fallback (`chatService.js`)
- Plant Tree card (symbolic offset card on Dashboard)
- Demo data seeding (`/api/demo/seed`) & clearing (`/api/demo/clear`)

## 3. Technical Issues Found (Phase 0 & Earlier Fixes)
- Fixed missing `Leaf` import crash in `PlantTreeCard.jsx`
- Fixed unsafe `null` destructuring in `Dashboard.jsx`
- Fixed 1s full-Dashboard re-render by isolating `LiveClockBadge`
- Fixed silent overwrite of `weeklyTarget === 20`
- Fixed UTC-midnight date shift bug in `activities.js` and `period=custom` handling
- Fixed `CastError` returning HTTP 500 instead of 400
- Fixed non-JSON response handling in `api.js`
- Fixed meal emission factor text mismatch (`0.50/2.00` vs `1.00/2.50`)
- Fixed invalid Tailwind v3 utility classes in Dashboard/History components
- **Remaining:** `client/tailwind.config.js` lacks `darkMode: 'class'`; no PWA manifest/SW; no code splitting; no unit tests for new modules yet; offline sandbox has no internet to install extra npm packages (all new features built cleanly with existing deps + Node/browser built-ins).

## 4. Missing Features Being Added
- Modern collapsible sidebar + mobile nav + persistent Light/Dark theme + UI primitives + 404 page
- Versioned emission factor registry across Transport, Electricity, Food, Lifestyle, Waste + unit conversion + editable/recurring activities
- Advanced Dashboard (`Overview`, `Carbon Analytics`, `Smart Insights`) with 8 KPIs, 6 charts/heatmap, period/category filters, quick actions
- Interactive Explore Map (`Carbon Heatmap`, `Green Locations`, `Air Quality`, `Route Planner`) built with interactive SVG/Canvas map (no external CDN tile dependency needed; clearly marks regional/personal/AQI/estimated data)
- What-If Carbon Simulator with anti-double-counting logic, save/compare scenarios, convert to goal
- AI Carbon Advisor with offline rule-based engine + consent-gated Gemini chat + recommendation lifecycle
- Carbon Budgets & Goals (daily/weekly/monthly/annual/category/custom, threshold alerts 50/75/90/100%, countdown, edit/archive)
- Green Challenges (XP, levels, badges, streaks, challenges, symbolic Virtual Forest, opt-in leaderboard)
- Smart Receipt Scanner (file validation, optional local OCR/TextDetector + manual review table, spend-based disclaimer, no image retention)
- Reports & Data Export (Weekly/Monthly/Annual/Custom/Category preview, CSV export, Print-to-PDF, history)
- Optional Auth, Profile, Settings, 7-step skippable Onboarding, In-App Notification Center
- PWA manifest, icons, service worker (never caches private `/api/`), offline activity queue + sync
- Server-side rate limiting, security headers, `.env.example`, full documentation

## 5. Implementation Checklist
- [x] Phase 0 — Existing Project Analysis & `DEVELOPMENT_PLAN.md`
- [x] Phase 1 — UI/UX Modernization (theme, collapsible sidebar, mobile nav, UI kit, 404)
- [x] Phase 2 — Centralized Carbon Emissions Calculation Engine & Factors
- [x] Phase 3 — Advanced Dashboard (`Overview`, `Carbon Analytics`, `Smart Insights`)
- [x] Phase 4 — Interactive Carbon Map (`Carbon Heatmap`, `Green Locations`, `Air Quality`, `Route Planner`)
- [x] Phase 5 — What-If Carbon Simulator (`Create`, `Compare`, `Saved`)
- [x] Phase 6 — AI Carbon Advisor (rule-based + consent-gated Gemini chat)
- [x] Phase 7 — Carbon Budget & Goal Tracking
- [x] Phase 8 — Gamification & Virtual Forest (`Challenges`, `Achievements`, `Virtual Forest`, `Leaderboard`)
- [x] Phase 9 — Eco-Friendly Route Planner (enhanced & integrated)
- [x] Phase 10 — Smart Receipt Scanner (validated upload, local OCR when available, manual review, spend-based estimate)
- [x] Phase 11 — Reports & Data Export (CSV + print-PDF + preview + history)
- [x] Phase 12 — User Profile, Optional Auth, Settings & Onboarding
- [x] Phase 13 — Notifications & Smart Insights Center
- [x] Phase 14 — Database Models, Indexes, Ownership Checks & REST APIs
- [x] Phase 15 — PWA, Offline Queue & Route Code Splitting
- [x] Phase 16 — Security (rate limit, validation, `.env.example`) & Accessibility
- [x] Phase 17 — Automated Unit Tests, Build & Static Verification
- [x] Phase 18 — Full Documentation & Final Delivery Summary
