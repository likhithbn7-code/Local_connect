const express = require('express');
const {
  createReview,
  getProviderReviews,
  getMyReviews,
  deleteReview,
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public provider reviews
router.get('/provider/:providerId', getProviderReviews);

// Protected review routes
router.get('/mine', protect, authorize('customer'), getMyReviews);
router.post('/', protect, authorize('customer'), createReview);
router.delete('/:id', protect, deleteReview);

module.exports = router;
