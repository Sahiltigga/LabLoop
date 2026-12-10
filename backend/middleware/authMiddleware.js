const User = require('../models/User');
const { verifyAccessToken } = require('../utils/tokens');

// Simple in-memory cache for user lookups (TTL: 30 seconds)
// In production, consider using Redis for distributed caching
const userCache = new Map();
const CACHE_TTL = 30 * 1000; // 30 seconds

const getCachedUser = (userId) => {
  const cached = userCache.get(userId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.user;
  }
  userCache.delete(userId);
  return null;
};

const setCachedUser = (userId, user) => {
  userCache.set(userId, { user, timestamp: Date.now() });
};

// Export for cache invalidation on user updates
const invalidateUserCache = (userId) => {
  userCache.delete(userId);
};

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no bearer token provided.',
    });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no bearer token provided.',
    });
  }

  try {
    const decoded = verifyAccessToken(token);

    // Check cache first
    let user = getCachedUser(decoded.id);

    if (!user) {
      user = await User.findById(decoded.id)
        .select('-password')
        .populate('department', 'name code')
        .lean();

      if (user) {
        setCachedUser(decoded.id, user);
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists.',
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Your account is disabled or awaiting verification.',
      });
    }

    // Convert lean doc to mongoose doc-like object for compatibility
    req.user = user;
    req.auth = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'Access token has expired. Please refresh your session.',
      });
    }

    console.warn('[AuthMiddleware] Access token verification failed:', error.message);
    return res.status(401).json({
      success: false,
      code: 'TOKEN_INVALID',
      message: 'Not authorized, invalid access token.',
    });
  }
};

module.exports = { protect, invalidateUserCache };
