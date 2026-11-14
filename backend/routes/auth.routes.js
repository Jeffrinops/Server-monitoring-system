// routes/auth.routes.js
// Authentication routes — login is public, /me is protected.

const { Router } = require('express');
const controller = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');

const router = Router();

// Public
router.post('/login', controller.login);

// Protected — requires valid JWT
router.get('/me', requireAuth, controller.getMe);

module.exports = router;
