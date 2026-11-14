// controllers/application.controller.js
// CRUD operations for the `applications` table.

const { pool } = require('../config/db');
const logger = require('../utils/logger');
const { regenerateTargets } = require('../services/prometheus-target.service');

// GET /api/applications
exports.getAll = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.*, s.name AS server_name, s.ip_address AS server_ip
       FROM applications a
       LEFT JOIN servers s ON a.server_id = s.id
       ORDER BY a.created_at DESC`
    );
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    next(err);
  }
};

// GET /api/applications/:id
exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `SELECT a.*, s.name AS server_name, s.ip_address AS server_ip
       FROM applications a
       LEFT JOIN servers s ON a.server_id = s.id
       WHERE a.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

// POST /api/applications
exports.create = async (req, res, next) => {
  try {
    const { name, url, description, server_id, is_monitored } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO applications (name, url, description, server_id, is_monitored)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [name, url, description || null, server_id || null, is_monitored !== undefined ? is_monitored : true]
    );
    logger.info(`Application created: ${name} (${url})`);
    res.status(201).json({ success: true, data: rows[0] });

    // Regenerate Prometheus targets (fire-and-forget)
    regenerateTargets().catch((err) =>
      logger.error('Target regeneration failed after application create:', err.message)
    );
  } catch (err) {
    // Foreign key violation (server_id does not exist)
    if (err.code === '23503') {
      return res.status(400).json({
        success: false,
        message: 'Referenced server does not exist',
      });
    }
    next(err);
  }
};

// PUT /api/applications/:id
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, url, description, server_id, is_monitored, current_status } = req.body;

    const { rows } = await pool.query(
      `UPDATE applications
       SET name = COALESCE($1, name),
           url = COALESCE($2, url),
           description = COALESCE($3, description),
           server_id = COALESCE($4, server_id),
           is_monitored = COALESCE($5, is_monitored),
           current_status = COALESCE($6, current_status)
       WHERE id = $7 RETURNING *`,
      [name, url, description, server_id, is_monitored, current_status, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    logger.info(`Application updated: #${id}`);
    res.json({ success: true, data: rows[0] });

    // Regenerate Prometheus targets (fire-and-forget)
    regenerateTargets().catch((err) =>
      logger.error('Target regeneration failed after application update:', err.message)
    );
  } catch (err) {
    if (err.code === '23503') {
      return res.status(400).json({
        success: false,
        message: 'Referenced server does not exist',
      });
    }
    next(err);
  }
};

// DELETE /api/applications/:id
exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      'DELETE FROM applications WHERE id = $1 RETURNING *',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    logger.info(`Application deleted: #${id}`);
    res.json({ success: true, message: 'Application deleted', data: rows[0] });

    // Regenerate Prometheus targets (fire-and-forget)
    regenerateTargets().catch((err) =>
      logger.error('Target regeneration failed after application delete:', err.message)
    );
  } catch (err) {
    next(err);
  }
};
