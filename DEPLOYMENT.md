# CarbonMap — Deployment Guide

- **Security checklist before deploying:**
  - Set a strong random `AUTH_SECRET` (32+ chars)
  - Never commit `.env` or expose `AI_API_KEY` / `MONGODB_URI` to `client/`
  - Set `CLIENT_URL` to your exact production frontend origin
  - Set `NODE_ENV=production` so dev password reset tokens are never returned in API responses
- **Single-service deployment:** Run `npm run build` then `npm start` (Express serves `client/dist` and `/api/*`).
- **Split deployment:** Deploy `client/` (Vite static build, `VITE_API_URL=https://api.example.com/api`) and `server/` (`npm start`).

