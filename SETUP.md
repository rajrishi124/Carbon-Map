# CarbonMap — Setup Guide

## Prerequisites
- Node.js 18+ (tested on Node 25)
- npm 9+
- Optional: MongoDB Atlas or local MongoDB (in-memory fallback boots automatically when `MONGODB_URI` is empty and binary is cached/downloadable)

## Local Setup
1. Copy `.env.example` to `.env` (for the server) and configure `MONGODB_URI`, `AUTH_SECRET`, and optional `AI_API_KEY`.
2. Install dependencies:
   ```bash
   npm run install:all
   ```
3. Run tests:
   ```bash
   npm test
   ```
4. Start backend (port `5000`):
   ```bash
   npm run start:server
   ```
5. Start frontend dev server (port `5173`, proxies `/api` to `:5000`):
   ```bash
   npm run dev:client
   ```
6. Or build & preview production frontend (port `4173`):
   ```bash
   npm --prefix client run build
   npm --prefix client run preview -- --port 4173
   ```
   *(Server CORS allows `5173` and `4173`, and serves `client/dist` directly on port `5000` when built.)*

