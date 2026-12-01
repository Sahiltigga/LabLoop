const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  getMe,
  updateProfile,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const {
  loginRateLimiter,
  refreshRateLimiter,
} = require('../middleware/rateLimiters');

router.post('/register', registerUser);
router.post('/login', loginRateLimiter, loginUser);
router.post('/refresh', refreshRateLimiter, refreshAccessToken);
router.post('/logout', logoutUser);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

module.exports = router;
