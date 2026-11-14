// services/auth.service.js
// Handles initial admin account seeding and credential verification.

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const logger = require('../utils/logger');

const SALT_ROUNDS = 12;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error(
    'JWT_SECRET must be configured and contain at least 32 characters'
  );
}
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

// ──────────────────────────────────────────────
// Seed initial admin account
// ──────────────────────────────────────────────

/**
 * Creates the initial admin account from environment variables
 * if no user exists yet. Does NOT overwrite an existing account.
 */
async function seedAdminAccount() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !password) {
    logger.warn('ADMIN_USERNAME or ADMIN_PASSWORD not set — skipping admin account seed');
    return;
  }

  if (!JWT_SECRET) {
    logger.error('JWT_SECRET is not configured — authentication will not work');
    return;
  }

  try {
    // Check if any user already exists
    const { rows } = await pool.query('SELECT id FROM users LIMIT 1');

    if (rows.length > 0) {
      logger.debug('Admin account already exists — skipping seed');
      return;
    }

    // Hash the password and insert
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    await pool.query(
      'INSERT INTO users (username, password_hash) VALUES ($1, $2)',
      [username, hash]
    );

    logger.info('Initial admin account created successfully');
  } catch (err) {
    logger.error('Failed to seed admin account:', err.message);
    throw err;
  }
}

// ──────────────────────────────────────────────
// Authenticate user
// ──────────────────────────────────────────────

/**
 * Validates credentials and returns a JWT on success.
 * @param {string} username
 * @param {string} password
 * @returns {{ token: string, user: { id, username } }}
 */
async function login(username, password) {
  // Look up user
  const { rows } = await pool.query(
    'SELECT id, username, password_hash FROM users WHERE username = $1',
    [username]
  );

  if (rows.length === 0) {
    return null; // User not found
  }

  const user = rows[0];

  // Compare password
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return null; // Wrong password
  }

  // Generate JWT
  const token = jwt.sign(
    { id: user.id, username: user.username },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
    },
  };
}

// ──────────────────────────────────────────────
// Verify JWT
// ──────────────────────────────────────────────

/**
 * Verifies a JWT token and returns the decoded payload.
 * @param {string} token
 * @returns {object|null} Decoded payload or null if invalid
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

// ──────────────────────────────────────────────
// Get user by ID
// ──────────────────────────────────────────────

async function getUserById(id) {
  const { rows } = await pool.query(
    'SELECT id, username, created_at FROM users WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

module.exports = {
  seedAdminAccount,
  login,
  verifyToken,
  getUserById,
};
