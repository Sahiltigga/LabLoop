const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from .env in local development (Render injects process.env directly)
dotenv.config({ path: path.join(__dirname, '.env') });

// Fail fast if critical JWT secrets are missing
if (!process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
  console.error(
    '[Server Error] Missing JWT_ACCESS_SECRET or JWT_REFRESH_SECRET in environment variables.'
  );
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { apiRateLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Trust single proxy hop on Render / reverse proxies (prevents X-Forwarded-For spoofing)
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Body & Cookie Parser Middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Strict Origin-Matched CORS Middleware (required for HttpOnly credentialed cookies)
const normalizeOrigin = (url) => url.trim().replace(/\/+$/, '');
const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins =
  process.env.NODE_ENV === 'production'
    ? configuredOrigins
    : Array.from(
      new Set([
        ...configuredOrigins,
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:5174',
        'http://127.0.0.1:5174',
      ])
    );

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow non-browser / server-to-server requests with no Origin header (e.g., Render health checks, curl)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      return callback(new Error('CORS policy: Access denied from this origin.'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Root & Render Health Check endpoints (mounted before rate limiter so platform probes never hit 429)
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'LabLoop API is running',
    version: '1.1.0',
    service: 'LabLoop REST API Engine',
  });
});

app.get('/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'OK' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
    message: dbReady
      ? 'LabLoop backend is running'
      : 'LabLoop backend is waiting for MongoDB',
  });
});

app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'online' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
    service: 'LabLoop REST API Engine',
  });
});

// General API Rate Limiter registered before protected/public /api resource routes
app.use('/api', apiRateLimiter);

// Mount Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/departments', require('./routes/departmentRoutes'));
app.use('/api/laboratories', require('./routes/laboratoryRoutes'));
app.use('/api/equipment', require('./routes/equipmentRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/maintenance', require('./routes/maintenanceRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/recommendations', require('./routes/recommendationRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Start Server - Ensure database connection is established BEFORE accepting traffic
const startServer = async () => {
  try {
    await connectDB();

    // Auto-seed if empty database (disabled in production by default, enable with AUTO_SEED=true)
    if (process.env.AUTO_SEED === 'true') {
      try {
        const User = require('./models/User');
        const count = await User.countDocuments();
        if (count === 0) {
          console.log(
            '[LabLoop Server] Empty database detected. Auto-seeding initial demonstration data...'
          );
          const seedDatabase = require('./scripts/seed');
          await seedDatabase();
        }
      } catch (seedErr) {
        console.warn('[LabLoop Server] Auto-seed check notice:', seedErr.message);
      }
    }

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`[LabLoop Server] Running on port ${PORT}`);
      console.log(`[LabLoop API] Base URL: http://localhost:${PORT}/api`);
    });

    return server;
  } catch (error) {
    console.error(`[Server Error] Startup failed: ${error.message}`);
    process.exit(1);
  }
};

startServer();

module.exports = app;
