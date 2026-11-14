// middleware/auth.js
// JWT authentication middleware.
// Protects API routes by verifying the Authorization header.

const { verifyToken } = require('../services/auth.service');

/**
 * Express middleware that requires a valid JWT in the Authorization header.
 * Sets req.user on success; returns 401 on failure.
 */
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }

  // Attach user info to request
  req.user = decoded;
  next();
}

module.exports = { requireAuth };
