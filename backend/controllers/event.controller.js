// controllers/event.controller.js
// Read-only endpoints for monitoring_events.

const { pool } = require('../config/db');

// GET /api/events
exports.getAll = async (req, res, next) => {
  try {
    const { event_type, server_id, application_id, resolved, limit = 100, offset = 0 } = req.query;

    let query = `
      SELECT me.*,
             s.name  AS server_name,
             a.name  AS application_name
      FROM monitoring_events me
      LEFT JOIN servers s      ON me.server_id = s.id
      LEFT JOIN applications a ON me.application_id = a.id
      WHERE 1=1
    `;
    const params = [];
    let paramIdx = 1;

    if (event_type) {
      query += ` AND me.event_type = $${paramIdx++}`;
      params.push(event_type);
    }
    if (server_id) {
      query += ` AND me.server_id = $${paramIdx++}`;
      params.push(server_id);
    }
    if (application_id) {
      query += ` AND me.application_id = $${paramIdx++}`;
      params.push(application_id);
    }
    if (resolved !== undefined) {
      query += ` AND me.resolved = $${paramIdx++}`;
      params.push(resolved === 'true');
    }

    query += ` ORDER BY me.created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx++}`;
    params.push(parseInt(limit, 10), parseInt(offset, 10));

    const { rows } = await pool.query(query, params);

    // Get total count for pagination
    let countQuery = `SELECT COUNT(*) FROM monitoring_events me WHERE 1=1`;
    const countParams = [];
    let cIdx = 1;
    if (event_type) { countQuery += ` AND me.event_type = $${cIdx++}`; countParams.push(event_type); }
    if (server_id) { countQuery += ` AND me.server_id = $${cIdx++}`; countParams.push(server_id); }
    if (application_id) { countQuery += ` AND me.application_id = $${cIdx++}`; countParams.push(application_id); }
    if (resolved !== undefined) { countQuery += ` AND me.resolved = $${cIdx++}`; countParams.push(resolved === 'true'); }

    const countResult = await pool.query(countQuery, countParams);

    res.json({
      success: true,
      count: rows.length,
      total: parseInt(countResult.rows[0].count, 10),
      data: rows,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/events/:id
exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `SELECT me.*,
              s.name  AS server_name,
              a.name  AS application_name
       FROM monitoring_events me
       LEFT JOIN servers s      ON me.server_id = s.id
       LEFT JOIN applications a ON me.application_id = a.id
       WHERE me.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};
