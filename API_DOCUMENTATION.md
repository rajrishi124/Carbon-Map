# CarbonMap — REST API Documentation

All endpoints return JSON `{ success: boolean, ... }`. Optional header: `Authorization: Bearer <token>`.

| Area | Method | Endpoint | Notes |
|---|---|---|---|
| Health | GET | `/api/health` | Service status |
| Auth | POST | `/api/auth/register`, `/login`, `/logout` | Optional accounts (`scrypt` + HMAC token) |
| Auth | GET/PUT | `/api/auth/me`, `/profile` | Protected profile & preferences |
| Auth | POST | `/api/auth/reset-request`, `/reset` | Password reset flow (dev token returned when `NODE_ENV !== 'production'`) |
| Auth | GET/DELETE | `/api/auth/export`, `/account` | Full JSON export & permanent deletion |
| Factors | GET | `/api/emission-factors` | Registry v2.0.0 (`?category=...`) |
| Factors | POST | `/api/emission-factors/convert`, `/preview` | Unit conversion & deterministic preview |
| Activities | GET/POST | `/api/activities` | Filters: `type`, `category`, `period`, `startDate`, `endDate`, `search`, `sort`, `page`, `limit` |
| Activities | GET/PUT/DELETE | `/api/activities/:id` | Edit recalculates CO₂e & preserves factor version |
| Dashboard | GET | `/api/dashboard` | Core Mon–Sun summary |
| Analytics | GET | `/api/dashboard/analytics` | `period`, `startDate`, `endDate`, `category` |
| Targets | GET/PUT | `/api/target` | Daily/weekly/monthly limits |
| Goals | GET/POST/PUT/DELETE | `/api/goals`, `/:id` | Computes usage + 50/75/90/100% alerts |
| Simulations | GET | `/api/simulations/presets`, `/baseline`, `/` | Baseline from real logs or manual |
| Simulations | POST/DELETE | `/api/simulations/calculate`, `/`, `/:id/to-goal`, `/:id` | Anti-double-counting engine |
| Advisor | GET/PUT/POST | `/api/advisor/recommendations`, `/:id/status`, `/:id/to-goal` | Offline rule-based recommendations |
| AI Chat | GET/POST | `/api/ai/status`, `/chat`, `/eco-coach` | Server-side Gemini key + fallback |
| Gamification | GET/POST/PUT | `/api/gamification`, `/claim-badge`, `/claim-challenge`, `/plant-virtual-tree`, `/preferences`, `/leaderboard` | Dedupe-protected XP & symbolic forest |
| Locations | GET/POST/DELETE | `/api/locations/layers`, `/air-quality`, `/`, `/:id` | Private saved locations + reference layers |
| Routes | GET/POST/DELETE | `/api/routes/presets`, `/calculate`, `/saved`, `/saved/:id` | Manual distance-based comparison |
| Notifications | GET/POST/PUT/DELETE | `/api/notifications`, `/generate-insights`, `/:id/read`, `/read-all`, `/:id` | Deduplicated alerts |
| Reports | GET/POST | `/api/reports/history`, `/generate`, `/export/csv` | Preview, CSV & history |
| Demo | POST/DELETE | `/api/demo/seed`, `/clear` | Local demo helpers |

