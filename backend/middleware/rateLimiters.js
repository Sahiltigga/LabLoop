const rateLimit = require('express-rate-limit');

const buildRateLimitHandler = (message) => (req, res) => {
  res.status(429).json({
    success: false,
    message,
  });
};

/**
 * Login Rate Limiter
 * Window: 15 minutes | Max: 5 attempts per IP
 * Prevents credential stuffing & brute-force login attacks.
 */
const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: buildRateLimitHandler('Too many login attempts. Please try again later.'),
});

/**
 * Refresh Token Rate Limiter
 * Window: 15 minutes | Max: 20 requests per IP
 * Bounds silent refresh/rotation frequency per client.
 */
const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: buildRateLimitHandler(
    'Too many token refresh requests. Please try again later.'
  ),
});

/**
 * General API Rate Limiter
 * Window: 15 minutes | Max: 100 requests per IP
 * Protects REST endpoints from automated abuse without blocking normal app usage.
 * Skips OPTIONS requests to allow CORS preflight.
 */
const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: buildRateLimitHandler('Too many API requests. Please try again later.'),
  skip: (req) => req.method === 'OPTIONS',
});

module.exports = {
  loginRateLimiter,
  refreshRateLimiter,
  apiRateLimiter,
};
