// controllers/server.controller.js
// CRUD operations for the `servers` table.

const { pool } = require('../config/db');
const logger = require('../utils/logger');
const { regenerateTargets } = require('../services/prometheus-target.service');

// GET /api/servers
exports.getAll = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM servers ORDER BY created_at DESC'
    );
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    next(err);
  }
};

// GET /api/servers/:id
exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query('SELECT * FROM servers WHERE id = $1', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

// POST /api/servers
exports.create = async (req, res, next) => {
  try {
    const { name, ip_address, description, prometheus_instance } = req.body;

    // Default prometheus_instance to ip:9100 if not provided
    const promInstance = prometheus_instance || `${ip_address}:9100`;

    const { rows } = await pool.query(
      `INSERT INTO servers (name, ip_address, description, prometheus_instance)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, ip_address, description || null, promInstance]
    );
    logger.info(`Server created: ${name} (${ip_address})`);
    res.status(201).json({ success: true, data: rows[0] });

    // Regenerate Prometheus targets (fire-and-forget — don't block response)
    regenerateTargets().catch((err) =>
      logger.error('Target regeneration failed after server create:', err.message)
    );
  } catch (err) {
    // Unique constraint on ip_address
    if (err.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'A server with this IP address already exists',
      });
    }
    next(err);
  }
};

// PUT /api/servers/:id
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, ip_address, description, is_active, prometheus_instance } = req.body;

    const { rows } = await pool.query(
      `UPDATE servers
       SET name = COALESCE($1, name),
           ip_address = COALESCE($2, ip_address),
           description = COALESCE($3, description),
           is_active = COALESCE($4, is_active),
           prometheus_instance = COALESCE($5, prometheus_instance)
       WHERE id = $6 RETURNING *`,
      [name, ip_address, description, is_active, prometheus_instance, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }
    logger.info(`Server updated: #${id}`);
    res.json({ success: true, data: rows[0] });

    // Regenerate Prometheus targets (fire-and-forget)
    regenerateTargets().catch((err) =>
      logger.error('Target regeneration failed after server update:', err.message)
    );
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'A server with this IP address already exists',
      });
    }
    next(err);
  }
};

// DELETE /api/servers/:id
exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      'DELETE FROM servers WHERE id = $1 RETURNING *',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Server not found' });
    }
    logger.info(`Server deleted: #${id}`);
    res.json({ success: true, message: 'Server deleted', data: rows[0] });

    // Regenerate Prometheus targets (fire-and-forget)
    regenerateTargets().catch((err) =>
      logger.error('Target regeneration failed after server delete:', err.message)
    );
  } catch (err) {
    next(err);
  }
};
