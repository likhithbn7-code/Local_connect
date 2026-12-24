const mongoose = require('mongoose');
const Review = require('../models/Review');
const ServiceRequest = require('../models/ServiceRequest');
const ProviderProfile = require('../models/ProviderProfile');
const ApiError = require('../utils/ApiError');
const { createNotification } = require('../services/notificationService');

/**
 * POST /api/v1/reviews (Customer only)
 * Submits a verified 1-5 star review for a completed service request.
 * Only one review is allowed per completed request.
 */
async function createReview(req, res) {
  const { request: requestId, rating, comment = '' } = req.body || {};

  if (!requestId || !mongoose.isValidObjectId(requestId)) {
    throw new ApiError(400, 'A valid service request ID is required.');
  }

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new ApiError(400, 'Rating must be a whole number between 1 and 5.');
  }

  if (typeof comment !== 'string' || comment.trim().length > 1000) {
    throw new ApiError(400, 'Comment cannot exceed 1000 characters.');
  }

  const serviceRequest = await ServiceRequest.findById(requestId);
  if (!serviceRequest) {
    throw new ApiError(404, 'Service request not found.');
  }

  if (!serviceRequest.customer.equals(req.user._id)) {
    throw new ApiError(403, 'You can only review your own service requests.');
  }

  if (serviceRequest.status !== 'completed') {
    throw new ApiError(409, 'Only completed service requests can be reviewed.');
  }

  const existing = await Review.findOne({ request: requestId });
  if (existing) {
    throw new ApiError(409, 'You have already submitted a review for this request.');
  }

  const review = await Review.create({
    request: serviceRequest._id,
    service: serviceRequest.service,
    customer: req.user._id,
    provider: serviceRequest.provider,
    rating: numericRating,
    comment: comment.trim(),
  });

  const stats = await Review.recalculateProviderRating(serviceRequest.provider);

  await createNotification({
    recipient: serviceRequest.provider,
    type: 'review_received',
    title: `New ${numericRating}-star review received`,
    message: `${req.user.fullName} rated "${serviceRequest.serviceSnapshot.title}" ${numericRating}/5.`,
    relatedId: review._id,
    link: '/provider/dashboard',
  });

  await review.populate([
    { path: 'customer', select: 'fullName avatarUrl' },
    { path: 'service', select: 'title' },
  ]);

  res.status(201).json({
    success: true,
    message: 'Thank you for your review!',
    data: {
      review,
      providerRating: stats,
    },
  });
}

/**
 * GET /api/v1/reviews/provider/:providerId (Public)
 * Returns paginated reviews and rating summary for a service provider.
 */
async function getProviderReviews(req, res) {
  const { providerId } = req.params;
  if (!mongoose.isValidObjectId(providerId)) {
    throw new ApiError(400, 'Invalid provider ID.');
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const [reviews, total, profile] = await Promise.all([
    Review.find({ provider: providerId })
      .populate('customer', 'fullName avatarUrl')
      .populate('service', 'title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments({ provider: providerId }),
    ProviderProfile.findOne({ user: providerId }).select('averageRating totalReviews'),
  ]);

  res.status(200).json({
    success: true,
    data: {
      reviews,
      summary: {
        averageRating: profile?.averageRating || 0,
        totalReviews: profile?.totalReviews || 0,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
}

/**
 * GET /api/v1/reviews/mine (Customer)
 * Returns reviews submitted by the logged-in customer.
 */
async function getMyReviews(req, res) {
  const reviews = await Review.find({ customer: req.user._id })
    .populate('provider', 'fullName avatarUrl')
    .populate('service', 'title')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: {
      count: reviews.length,
      reviews,
    },
  });
}

/**
 * DELETE /api/v1/reviews/:id (Review author or Admin)
 * Removes a review and recalculates the provider's aggregate rating.
 */
async function deleteReview(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid review ID.');
  }

  const review = await Review.findById(id);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  const isAuthor = review.customer.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isAuthor && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to delete this review.');
  }

  const providerId = review.provider;
  await review.deleteOne();
  const stats = await Review.recalculateProviderRating(providerId);

  res.status(200).json({
    success: true,
    message: 'Review deleted successfully.',
    data: { providerRating: stats },
  });
}

module.exports = {
  createReview,
  getProviderReviews,
  getMyReviews,
  deleteReview,
};
