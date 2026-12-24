const express = require('express');
const {
  getMyProfile,
  updateMyProfile,
  updateProviderProfile,
  getPublicProviderProfile,
} = require('../controllers/profileController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public provider profile lookup (must come before or cleanly alongside /me routes)
router.get('/provider/:userId', getPublicProviderProfile);

// Authenticated user profile routes
router.get('/me', protect, getMyProfile);
router.patch('/me', protect, updateMyProfile);

// Provider-only business & availability profile update
router.patch('/provider', protect, authorize('provider'), updateProviderProfile);

module.exports = router;
