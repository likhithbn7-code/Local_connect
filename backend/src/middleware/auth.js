const User = require('../models/User');
const { verifyToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');

/**
 * Authenticates requests using a Bearer JWT from the Authorization header.
 * Attaches the active user document to req.user.
 */
async function protect(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please provide a Bearer token.');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication token is missing.');
  }

  const decoded = verifyToken(token);
  const user = await User.findById(decoded.sub);

  if (!user) {
    throw new ApiError(401, 'The account associated with this token no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'This account has been deactivated. Please contact support.');
  }

  req.user = user;
  next();
}

/**
 * Role-based authorization guard. Must be used after protect().
 * Example: router.patch('/provider', protect, authorize('provider'), updateProviderProfile)
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      throw new ApiError(401, 'Authentication required.');
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new ApiError(403, 'You do not have permission to perform this action.');
    }

    next();
  };
}

module.exports = {
  protect,
  authorize,
};
