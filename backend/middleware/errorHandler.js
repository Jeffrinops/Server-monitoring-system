// middleware/errorHandler.js
// Central error handling middleware for Express.
// Catches both operational errors and unexpected exceptions.

const logger = require('../utils/logger');

/**
 * Express error-handling middleware (4 arguments).
 */
function errorHandler(err, req, res, _next) {
  // Log the full error internally
  logger.error(`${req.method} ${req.originalUrl} — ${err.message}`, err);

  // Determine status code
  const statusCode = err.statusCode || err.status || 500;

  // Build response
  const response = {
    success: false,
    message: err.message || 'Internal Server Error',
  };

  // Include stack trace only in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = errorHandler;
