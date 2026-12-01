const User = require('../models/User');
const { verifyAccessToken } = require('../utils/tokens');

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

    const user = await User.findById(decoded.id)
      .select('-password')
      .populate('department', 'name code');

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

module.exports = { protect };
