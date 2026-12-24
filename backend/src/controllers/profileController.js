const mongoose = require('mongoose');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const ApiError = require('../utils/ApiError');
const {
  validateUserProfileUpdate,
  validateProviderProfileUpdate,
} = require('../validators/profileValidator');

/**
 * GET /api/v1/profiles/me (Protected)
 * Returns the logged-in user's profile (plus provider profile if role is provider).
 */
async function getMyProfile(req, res) {
  const providerProfile =
    req.user.role === 'provider' ? await ProviderProfile.findOne({ user: req.user._id }) : null;

  res.status(200).json({
    success: true,
    data: {
      user: req.user,
      ...(providerProfile ? { providerProfile } : {}),
    },
  });
}

/**
 * PATCH /api/v1/profiles/me (Protected)
 * Updates basic account fields (fullName, phone, avatarUrl).
 * Role, email, password, and isActive cannot be modified here.
 */
async function updateMyProfile(req, res) {
  const updates = validateUserProfileUpdate(req.body);

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user },
  });
}

/**
 * PATCH /api/v1/profiles/provider (Protected — provider role only)
 * Creates or updates the authenticated provider's business details,
 * service area, GeoJSON location, and availability settings.
 */
async function updateProviderProfile(req, res) {
  const updates = validateProviderProfileUpdate(req.body);

  const providerProfile = await ProviderProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: updates },
    {
      returnDocument: 'after',
      runValidators: true,
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );

  res.status(200).json({
    success: true,
    message: 'Provider profile updated successfully.',
    data: { providerProfile },
  });
}

/**
 * GET /api/v1/profiles/provider/:userId (Public)
 * Returns a provider's public-facing profile for customers browsing providers.
 * Excludes private user fields (email, password, isActive).
 */
async function getPublicProviderProfile(req, res) {
  const { userId } = req.params;

  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(400, 'Invalid provider user ID.');
  }

  const providerProfile = await ProviderProfile.findOne({ user: userId }).populate({
    path: 'user',
    match: { role: 'provider', isActive: true },
    select: 'fullName avatarUrl role createdAt',
  });

  if (!providerProfile || !providerProfile.user) {
    throw new ApiError(404, 'Service provider profile not found.');
  }

  res.status(200).json({
    success: true,
    data: { providerProfile },
  });
}

module.exports = {
  getMyProfile,
  updateMyProfile,
  updateProviderProfile,
  getPublicProviderProfile,
};
