/**
 * Handles requests that do not match any defined API route.
 * Forwards a 404 Error into the centralized error handler.
 */
function notFound(req, res, next) {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
}

module.exports = notFound;
