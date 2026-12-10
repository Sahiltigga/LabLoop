const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const {
  REFRESH_COOKIE_NAME,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  getRefreshExpiryDate,
  getRefreshCookieOptions,
  getClearRefreshCookieOptions,
} = require('../utils/tokens');
const { invalidateUserCache } = require('../middleware/authMiddleware');

const EMAIL_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
const SELF_REGISTRATION_ROLES = ['student', 'faculty', 'technician'];

const buildSafeUser = (userDoc) => ({
  _id: userDoc._id,
  name: userDoc.name,
  email: userDoc.email,
  role: userDoc.role,
  department: userDoc.department,
  studentOrEmployeeId: userDoc.studentOrEmployeeId,
  phone: userDoc.phone,
  isVerified: userDoc.isVerified,
});

const issueSessionTokens = async (res, userDoc) => {
  const accessToken = generateAccessToken(userDoc);
  const refreshToken = generateRefreshToken(userDoc);
  const tokenHash = hashToken(refreshToken);

  await RefreshToken.create({
    user: userDoc._id,
    tokenHash,
    expiresAt: getRefreshExpiryDate(),
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  return { accessToken, tokenHash };
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      department,
      studentOrEmployeeId,
      phone,
    } = req.body;

    if (!name || !name.trim() || !email || !email.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const requestedRole = (role || 'student').toLowerCase().trim();
    if (!SELF_REGISTRATION_ROLES.includes(requestedRole)) {
      return res.status(403).json({
        success: false,
        message:
          'Self-registration is restricted to student, faculty, and technician roles.',
      });
    }

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email address already exists.',
      });
    }

    // Password is hashed automatically by UserSchema pre('save') hook with bcrypt (cost 12)
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: requestedRole,
      department: department || null,
      studentOrEmployeeId: studentOrEmployeeId ? studentOrEmployeeId.trim() : '',
      phone: phone ? phone.trim() : '',
    });

    const populatedUser = await User.findById(user._id)
      .select('-password')
      .populate('department', 'name code');

    const { accessToken } = await issueSessionTokens(res, populatedUser);

    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      accessToken,
      user: buildSafeUser(populatedUser),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user, issue short-lived access token & HttpOnly refresh cookie
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    // Explicitly include password hash because User schema sets select: false
    const user = await User.findOne({ email: normalizedEmail })
      .select('+password')
      .populate('department', 'name code');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Your account is disabled or pending verification.',
      });
    }

    const { accessToken } = await issueSessionTokens(res, user);

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      accessToken,
      user: buildSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Rotate refresh token via HttpOnly cookie and issue a fresh access token
// @route   POST /api/auth/refresh
// @access  Public (Cookie-authenticated)
const refreshAccessToken = async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    if (!rawRefreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token missing. Please log in again.',
      });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(rawRefreshToken);
    } catch (err) {
      res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token. Please log in again.',
      });
    }

    const tokenHash = hashToken(rawRefreshToken);
    const now = new Date();

    // Atomic compare-and-revoke prevents race conditions on concurrent refresh requests
    const claimedToken = await RefreshToken.findOneAndUpdate(
      {
        tokenHash,
        revokedAt: null,
        expiresAt: { $gt: now },
      },
      { $set: { revokedAt: now } },
      { returnDocument: 'after' }
    );

    if (!claimedToken) {
      const existingRecord = await RefreshToken.findOne({ tokenHash });
      res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());

      if (existingRecord && existingRecord.revokedAt !== null) {
        // Reuse of an already-rotated/revoked refresh token detected -> invalidate user's active sessions
        await RefreshToken.updateMany(
          { user: existingRecord.user, revokedAt: null },
          { $set: { revokedAt: now } }
        );
        console.warn(
          `[AuthSecurity] Refresh token reuse detected for user ${existingRecord.user}. Active sessions revoked.`
        );
        return res.status(401).json({
          success: false,
          message:
            'Refresh token reuse detected. Your session has been invalidated for security. Please log in again.',
        });
      }

      return res.status(401).json({
        success: false,
        message: 'Refresh token expired or invalid. Please log in again.',
      });
    }

    const user = await User.findById(decoded.id)
      .select('-password')
      .populate('department', 'name code');

    if (!user || !user.isVerified) {
      res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());
      return res.status(401).json({
        success: false,
        message: 'User account is unavailable or disabled. Please log in again.',
      });
    }

    const { accessToken, tokenHash: newTokenHash } = await issueSessionTokens(
      res,
      user
    );

    await RefreshToken.findByIdAndUpdate(claimedToken._id, {
      $set: { replacedByTokenHash: newTokenHash },
    });

    res.status(200).json({
      success: true,
      accessToken,
      user: buildSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Revoke current refresh token session and clear HttpOnly cookie
// @route   POST /api/auth/logout
// @access  Public (Idempotent cookie revocation)
const logoutUser = async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    if (rawRefreshToken) {
      const tokenHash = hashToken(rawRefreshToken);
      await RefreshToken.findOneAndUpdate(
        { tokenHash, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }

    res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());

    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('department', 'name code');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile & password
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    user.name = req.body.name ? req.body.name.trim() : user.name;
    user.phone = req.body.phone !== undefined ? req.body.phone : user.phone;
    user.studentOrEmployeeId =
      req.body.studentOrEmployeeId !== undefined
        ? req.body.studentOrEmployeeId
        : user.studentOrEmployeeId;

    let passwordUpdated = false;
    if (req.body.password) {
      if (typeof req.body.password !== 'string' || req.body.password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters long.',
        });
      }

      if (req.body.currentPassword) {
        const currentMatches = await user.comparePassword(req.body.currentPassword);
        if (!currentMatches) {
          return res.status(401).json({
            success: false,
            message: 'Current password is incorrect.',
          });
        }
      }

      user.password = req.body.password;
      passwordUpdated = true;
    }

    await user.save();

    // Invalidate cache for this user
    invalidateUserCache(user._id);

    if (passwordUpdated) {
      // Revoke all existing refresh token sessions on password change
      await RefreshToken.updateMany(
        { user: user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
      if (req.cookies?.[REFRESH_COOKIE_NAME]) {
        await issueSessionTokens(res, user);
      }
    }

    const updatedUser = await User.findById(user._id)
      .select('-password')
      .populate('department', 'name code');

    res.status(200).json({
      success: true,
      message: passwordUpdated
        ? 'Profile and password updated! Prior sessions revoked.'
        : 'Profile updated successfully!',
      passwordUpdated,
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  getMe,
  updateProfile,
};
