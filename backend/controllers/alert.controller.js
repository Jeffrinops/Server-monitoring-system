// controllers/alert.controller.js
// Read-only endpoints for alert_history.

const { pool } = require('../config/db');

// GET /api/alerts
exports.getAll = async (req, res, next) => {
  try {
    const { alert_type, status, limit = 100, offset = 0 } = req.query;

    let query = `
      SELECT ah.*,
             me.event_type,
             me.description AS event_description,
             s.name AS server_name,
             a.name AS application_name
      FROM alert_history ah
      LEFT JOIN monitoring_events me ON ah.event_id = me.id
      LEFT JOIN servers s            ON me.server_id = s.id
      LEFT JOIN applications a       ON me.application_id = a.id
      WHERE 1=1
    `;
    const params = [];
    let paramIdx = 1;

    if (alert_type) {
      query += ` AND ah.alert_type = $${paramIdx++}`;
      params.push(alert_type);
    }
    if (status) {
      query += ` AND ah.status = $${paramIdx++}`;
      params.push(status);
    }

    query += ` ORDER BY ah.sent_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx++}`;
    params.push(parseInt(limit, 10), parseInt(offset, 10));

    const { rows } = await pool.query(query, params);

    res.json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/alerts/:id
exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `SELECT ah.*,
              me.event_type,
              me.description AS event_description,
              s.name AS server_name,
              a.name AS application_name
       FROM alert_history ah
       LEFT JOIN monitoring_events me ON ah.event_id = me.id
       LEFT JOIN servers s            ON me.server_id = s.id
       LEFT JOIN applications a       ON me.application_id = a.id
       WHERE ah.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};
