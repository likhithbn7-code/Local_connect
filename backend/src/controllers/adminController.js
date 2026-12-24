const mongoose = require('mongoose');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Service = require('../models/Service');
const ServiceRequest = require('../models/ServiceRequest');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const { createNotification } = require('../services/notificationService');

const VERIFICATION_VALUES = ['pending', 'verified', 'rejected'];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/v1/admin/stats (Admin only)
 * Computes live marketplace KPI counts across all collections.
 */
async function getAdminStats(req, res) {
  const [
    totalUsers,
    customers,
    providers,
    admins,
    activeUsers,
    pendingVerification,
    verifiedProviders,
    rejectedProviders,
    totalCategories,
    activeCategories,
    totalServices,
    activeServices,
    requestBreakdown,
    paymentAgg,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'provider' }),
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ isActive: true }),
    ProviderProfile.countDocuments({ verificationStatus: 'pending' }),
    ProviderProfile.countDocuments({ verificationStatus: 'verified' }),
    ProviderProfile.countDocuments({ verificationStatus: 'rejected' }),
    Category.countDocuments(),
    Category.countDocuments({ isActive: true }),
    Service.countDocuments(),
    Service.countDocuments({ isAvailable: true }),
    ServiceRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$amount' } } },
    ]),
  ]);

  const reqCounts = {
    total: 0,
    pending: 0,
    accepted: 0,
    in_progress: 0,
    completed: 0,
    cancelled: 0,
    rejected: 0,
  };
  requestBreakdown.forEach((row) => {
    reqCounts[row._id] = row.count;
    reqCounts.total += row.count;
  });

  res.status(200).json({
    success: true,
    data: {
      users: {
        total: totalUsers,
        customers,
        providers,
        admins,
        active: activeUsers,
      },
      providers: {
        pendingVerification,
        verified: verifiedProviders,
        rejected: rejectedProviders,
      },
      categories: {
        total: totalCategories,
        active: activeCategories,
      },
      services: {
        total: totalServices,
        active: activeServices,
      },
      requests: reqCounts,
      payments: {
        totalPaidCount: paymentAgg[0]?.count || 0,
        totalRevenueINR: paymentAgg[0]?.revenue || 0,
      },
    },
  });
}

/**
 * GET /api/v1/admin/users (Admin only)
 * Lists users with optional role, isActive, and search filters.
 */
async function listUsers(req, res) {
  const filter = {};
  if (req.query.role && ['customer', 'provider', 'admin'].includes(req.query.role)) {
    filter.role = req.query.role;
  }
  if (req.query.isActive === 'true') filter.isActive = true;
  if (req.query.isActive === 'false') filter.isActive = false;

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safeRegex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ fullName: safeRegex }, { email: safeRegex }];
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 25));
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  const providerIds = users.filter((u) => u.role === 'provider').map((u) => u._id);
  const profiles = providerIds.length
    ? await ProviderProfile.find({ user: { $in: providerIds } }).select(
        'user businessName serviceArea verificationStatus averageRating totalReviews'
      )
    : [];
  const profileMap = new Map(profiles.map((p) => [String(p.user), p]));

  const items = users.map((u) => {
    const obj = u.toJSON();
    if (u.role === 'provider') {
      obj.providerProfile = profileMap.get(String(u._id)) || null;
    }
    return obj;
  });

  res.status(200).json({
    success: true,
    data: {
      users: items,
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
 * PATCH /api/v1/admin/users/:id/status (Admin only)
 * Activates or deactivates a user account. Admins cannot deactivate themselves.
 */
async function updateUserStatus(req, res) {
  const { id } = req.params;
  const { isActive } = req.body || {};

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid user ID.');
  }
  if (typeof isActive !== 'boolean') {
    throw new ApiError(400, 'isActive must be a boolean.');
  }
  if (String(req.user._id) === String(id) && isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own admin account.');
  }

  const user = await User.findByIdAndUpdate(
    id,
    { $set: { isActive } },
    { returnDocument: 'after' }
  );

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  res.status(200).json({
    success: true,
    message: `Account ${isActive ? 'activated' : 'deactivated'} successfully.`,
    data: { user },
  });
}

/**
 * PATCH /api/v1/admin/providers/:userId/verify (Admin only)
 * Updates a provider's verification status and sends them a notification.
 */
async function updateProviderVerification(req, res) {
  const { userId } = req.params;
  const { verificationStatus } = req.body || {};

  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(400, 'Invalid provider user ID.');
  }
  if (!VERIFICATION_VALUES.includes(verificationStatus)) {
    throw new ApiError(400, `verificationStatus must be one of: ${VERIFICATION_VALUES.join(', ')}.`);
  }

  const profile = await ProviderProfile.findOneAndUpdate(
    { user: userId },
    { $set: { verificationStatus } },
    { returnDocument: 'after' }
  );

  if (!profile) {
    throw new ApiError(404, 'Provider profile not found.');
  }

  await createNotification({
    recipient: userId,
    type: 'system',
    title: `Provider verification: ${verificationStatus}`,
    message:
      verificationStatus === 'verified'
        ? 'Your provider profile has been verified by the Local Connect team.'
        : `Your provider verification status was updated to ${verificationStatus}.`,
    relatedId: profile._id,
    link: '/profile',
  });

  res.status(200).json({
    success: true,
    message: `Provider marked as ${verificationStatus}.`,
    data: { providerProfile: profile },
  });
}

/**
 * GET /api/v1/admin/categories (Admin only)
 * Lists ALL categories including deactivated ones for moderation/reactivation.
 */
async function listAllCategories(req, res) {
  const categories = await Category.find().sort({ name: 1 });
  res.status(200).json({
    success: true,
    data: {
      count: categories.length,
      categories,
    },
  });
}

/**
 * GET /api/v1/admin/requests (Admin only)
 * Oversight list of recent service requests across the platform.
 */
async function listAllRequests(req, res) {
  const filter = {};
  const validStatuses = ['pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled'];
  if (req.query.status && validStatuses.includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const requests = await ServiceRequest.find(filter)
    .populate('customer', 'fullName email')
    .populate('provider', 'fullName email')
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({
    success: true,
    data: {
      count: requests.length,
      requests,
    },
  });
}

module.exports = {
  getAdminStats,
  listUsers,
  updateUserStatus,
  updateProviderVerification,
  listAllCategories,
  listAllRequests,
};
