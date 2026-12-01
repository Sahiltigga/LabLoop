const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const REFRESH_COOKIE_NAME = 'refreshToken';

/**
 * Parse duration strings (e.g., '10m', '7d', '24h', '60s') into milliseconds.
 */
const parseDurationToMs = (durationStr, fallbackMs) => {
  if (!durationStr || typeof durationStr !== 'string') return fallbackMs;
  const match = durationStr.trim().match(/^(\d+)([smhd])$/i);
  if (!match) return fallbackMs;

  const value = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
};

const getAccessSecret = () => {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new Error('JWT_ACCESS_SECRET environment variable is not configured.');
  }
  return secret;
};

const getRefreshSecret = () => {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) {
    throw new Error('JWT_REFRESH_SECRET environment variable is not configured.');
  }
  return secret;
};

/**
 * Generate a short-lived signed JWT access token (~10 minutes).
 * Payload includes user ID, role, and token type.
 */
const generateAccessToken = (user) => {
  const expiresIn = process.env.ACCESS_TOKEN_EXPIRES || '10m';
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      type: 'access',
    },
    getAccessSecret(),
    { expiresIn }
  );
};

/**
 * Generate a longer-lived signed JWT refresh token (7 days) with unique jti.
 */
const generateRefreshToken = (user) => {
  const expiresIn = process.env.REFRESH_TOKEN_EXPIRES || '7d';
  const jti = crypto.randomUUID();
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      type: 'refresh',
      jti,
    },
    getRefreshSecret(),
    { expiresIn }
  );
};

/**
 * Verify JWT access token and validate token type claim.
 */
const verifyAccessToken = (token) => {
  const decoded = jwt.verify(token, getAccessSecret());
  if (decoded.type !== 'access') {
    const err = new Error('Invalid token type for access verification.');
    err.name = 'JsonWebTokenError';
    throw err;
  }
  return decoded;
};

/**
 * Verify JWT refresh token and validate token type claim.
 */
const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(token, getRefreshSecret());
  if (decoded.type !== 'refresh') {
    const err = new Error('Invalid token type for refresh verification.');
    err.name = 'JsonWebTokenError';
    throw err;
  }
  return decoded;
};

/**
 * Hash a raw token using SHA-256 before storing or querying in MongoDB.
 */
const hashToken = (rawToken) => {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
};

/**
 * Compute Date object for refresh token expiration in MongoDB.
 */
const getRefreshExpiryDate = () => {
  const ttlMs = parseDurationToMs(
    process.env.REFRESH_TOKEN_EXPIRES || '7d',
    7 * 24 * 60 * 60 * 1000
  );
  return new Date(Date.now() + ttlMs);
};

/**
 * Build cookie options matching environment security requirements.
 * Development: httpOnly, secure: false, sameSite: 'lax', path: '/api/auth'
 * Production:  httpOnly, secure: true, sameSite: 'none', path: '/api/auth'
 */
const getRefreshCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const maxAge = parseDurationToMs(
    process.env.REFRESH_TOKEN_EXPIRES || '7d',
    7 * 24 * 60 * 60 * 1000
  );

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/api/auth',
    maxAge,
  };
};

/**
 * Clear refresh cookie using matching attributes (omitting maxAge/expires).
 */
const getClearRefreshCookieOptions = () => {
  const { httpOnly, secure, sameSite, path } = getRefreshCookieOptions();
  return { httpOnly, secure, sameSite, path };
};

module.exports = {
  REFRESH_COOKIE_NAME,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  getRefreshExpiryDate,
  getRefreshCookieOptions,
  getClearRefreshCookieOptions,
};
