const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/jwt');
const {
  validateRegisterInput,
  validateLoginInput,
  validateChangePasswordInput,
} = require('../validators/authValidator');

/**
 * POST /api/v1/auth/register
 * Registers a new customer or service provider account.
 * Admin accounts cannot be created via public signup.
 */
async function register(req, res) {
  const data = validateRegisterInput(req.body);

  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const user = await User.create({
    fullName: data.fullName,
    email: data.email,
    password: data.password,
    phone: data.phone,
    role: data.role,
  });

  let providerProfile = null;
  if (user.role === 'provider') {
    try {
      providerProfile = await ProviderProfile.create({ user: user._id });
    } catch (err) {
      // Avoid leaving a provider user without a matching profile record
      await User.findByIdAndDelete(user._id);
      throw err;
    }
  }

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    data: {
      token,
      user,
      ...(providerProfile ? { providerProfile } : {}),
    },
  });
}

/**
 * POST /api/v1/auth/login
 * Authenticates a user by email and password and issues a JWT.
 */
async function login(req, res) {
  const { email, password } = validateLoginInput(req.body);

  // password has select: false in User schema, so opt in explicitly for comparison
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'This account has been deactivated. Please contact support.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const providerProfile =
    user.role === 'provider' ? await ProviderProfile.findOne({ user: user._id }) : null;

  const token = signToken(user);

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      token,
      user,
      ...(providerProfile ? { providerProfile } : {}),
    },
  });
}

/**
 * GET /api/v1/auth/me (Protected)
 * Returns the currently authenticated user (and provider profile if role is provider).
 */
async function getCurrentUser(req, res) {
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
 * PATCH /api/v1/auth/change-password (Protected)
 * Verifies the current password, updates to a new hashed password, and returns a fresh JWT.
 */
async function changePassword(req, res) {
  const { currentPassword, newPassword } = validateChangePasswordInput(req.body);

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save(); // Triggers pre('save') bcrypt hashing

  const token = signToken(user);

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
    data: {
      token,
    },
  });
}

module.exports = {
  register,
  login,
  getCurrentUser,
  changePassword,
};
