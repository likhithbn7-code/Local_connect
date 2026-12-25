const { nodeEnv } = require('../config/env');

/**
 * Centralized Express error-handling middleware.
 * Ensures every error returns a consistent JSON structure and
 * never leaks stack traces in production.
 */
function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';

  // Mongoose invalid ObjectId (e.g. malformed ID in URL params)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose schema validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((fieldErr) => fieldErr.message)
      .join(', ');
  }

  // MongoDB duplicate key error (e.g. unique email already registered)
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyValue || {}).join(', ');
    message = fields ? `Duplicate value for field(s): ${fields}` : 'Duplicate resource error';
  }

  // JWT verification & expiry errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired. Please sign in again.';
  }

  if (statusCode >= 500 && nodeEnv !== 'test') {
    console.error('[ERROR]', err);
  }

  const payload = {
    success: false,
    message,
  };

  if (nodeEnv === 'development' && err.stack) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}

module.exports = errorHandler;
