const express = require('express');
const {
  getAdminStats,
  listUsers,
  updateUserStatus,
  updateProviderVerification,
  listAllCategories,
  listAllRequests,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Every admin route requires BOTH a valid JWT and role === 'admin'
router.use(protect, authorize('admin'));

router.get('/stats', getAdminStats);
router.get('/users', listUsers);
router.patch('/users/:id/status', updateUserStatus);
router.patch('/providers/:userId/verify', updateProviderVerification);
router.get('/categories', listAllCategories);
router.get('/requests', listAllRequests);

module.exports = router;
