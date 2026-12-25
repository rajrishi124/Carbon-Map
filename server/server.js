const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const { connectDB } = require('./config/db');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { attachUser } = require('./middleware/auth');
const { createRateLimiter } = require('./middleware/rateLimit');

// Load environment variables (from cwd, server/.env, or root .env)
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Security Middleware
app.use(helmet({ contentSecurityPolicy: false }));

// Cross-Origin Resource Sharing
const allowedOrigins = process.env.CLIENT_URL
  ? [
      process.env.CLIENT_URL,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:4173',
      'http://127.0.0.1:4173',
    ]
  : '*';

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parser with safe size limits
app.use(express.json({ limit: '250kb' }));
app.use(express.urlencoded({ extended: true, limit: '250kb' }));

// Attach optional user from Bearer token (preserves zero-auth guest/demo mode)
app.use('/api', attachUser);

// API Rate limiting
app.use('/api', createRateLimiter({ windowMs: 60_000, max: 300 }));
app.use('/api/auth', createRateLimiter({ windowMs: 60_000, max: 30, message: 'Too many authentication attempts. Please wait a minute.' }));

// Health Check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    product: 'CarbonMap',
    tagline: 'Map your impact. Make better choices.',
    timestamp: new Date().toISOString(),
  });
});

// Core & Extended Platform API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/emission-factors', require('./routes/emissionFactors'));
app.use('/api/activities', require('./routes/activities'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/target', require('./routes/target'));
app.use('/api/goals', require('./routes/goals'));
app.use('/api/simulations', require('./routes/simulations'));
app.use('/api/advisor', require('./routes/advisor'));
app.use('/api/gamification', require('./routes/gamification'));
app.use('/api/locations', require('./routes/locations'));
app.use('/api/routes/saved', require('./routes/savedRoutes'));
app.use('/api/routes', require('./routes/routes'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/demo', require('./routes/demo'));

// Serve built frontend assets in production if client/dist exists
const clientDistPath = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// 404 & Global Error Handling (for API requests)
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`  CarbonMap API Server running on port ${PORT}`);
    console.log(`  Health Check: http://localhost:${PORT}/api/health`);
    console.log(`=========================================`);
  });
}

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

module.exports = app;
