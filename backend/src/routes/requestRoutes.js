const express = require('express');
const {
  createRequest,
  listMyRequests,
  getRequestById,
  updateRequestStatus,
} = require('../controllers/serviceRequestController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All request endpoints require authentication
router.use(protect);

// Create a new request (customers only)
router.post('/', authorize('customer'), createRequest);

// Logged-in user's requests (must be declared before /:id)
router.get('/mine', authorize('customer', 'provider'), listMyRequests);

// Single request detail & status transition
router.get('/:id', getRequestById);
router.patch('/:id/status', authorize('customer', 'provider'), updateRequestStatus);

module.exports = router;
