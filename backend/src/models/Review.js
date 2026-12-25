const mongoose = require('mongoose');
const ProviderProfile = require('./ProviderProfile');

const reviewSchema = new mongoose.Schema(
  {
    // Unique constraint guarantees strictly one verified review per completed booking
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceRequest',
      required: true,
      unique: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1 star'],
      max: [5, 'Rating cannot exceed 5 stars'],
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be a whole number between 1 and 5',
      },
    },
    comment: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

reviewSchema.index({ provider: 1, createdAt: -1 });

/**
 * Recomputes a provider's averageRating and totalReviews from all Review documents
 * and persists the summary onto ProviderProfile for fast discovery filtering.
 */
reviewSchema.statics.recalculateProviderRating = async function recalculateProviderRating(providerId) {
  const stats = await this.aggregate([
    { $match: { provider: new mongoose.Types.ObjectId(providerId) } },
    {
      $group: {
        _id: '$provider',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const averageRating = stats.length > 0 ? Math.round(stats[0].averageRating * 10) / 10 : 0;
  const totalReviews = stats.length > 0 ? stats[0].totalReviews : 0;

  await ProviderProfile.findOneAndUpdate(
    { user: providerId },
    { $set: { averageRating, totalReviews } }
  );

  return { averageRating, totalReviews };
};

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;
