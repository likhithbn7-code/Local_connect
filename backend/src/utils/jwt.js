const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const ApiError = require('./ApiError');

function ensureSecretConfigured() {
  if (!jwtSecret) {
    throw new ApiError(500, 'Authentication is not configured on the server (missing JWT_SECRET).');
  }
}

/**
 * Signs a JWT access token containing the user's ID and role.
 */
function signToken(user) {
  ensureSecretConfigured();
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );
}

/**
 * Verifies a JWT access token and returns its decoded payload.
 */
function verifyToken(token) {
  ensureSecretConfigured();
  return jwt.verify(token, jwtSecret);
}

module.exports = {
  signToken,
  verifyToken,
};
