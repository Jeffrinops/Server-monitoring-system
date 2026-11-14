// controllers/monitoring.controller.js
// Endpoints that proxy Prometheus metrics through clean JSON responses.
// Uses prometheus.service.js which handles mock data when Prometheus is not available.

const { pool } = require('../config/db');
const prometheusService = require('../services/prometheus.service');

// Helper: Get server details from PostgreSQL using its IP address
async function getServerByIp(serverIp) {
  const { rows } = await pool.query(
    `SELECT id, name, ip_address, prometheus_instance
     FROM servers
     WHERE ip_address = $1 AND is_active = true`,
    [serverIp]
  );

  return rows[0] || null;
}

// GET /api/monitoring/cpu/:serverIp
exports.getCpu = async (req, res, next) => {
  try {
    const server = await getServerByIp(req.params.serverIp);

    if (!server) {
      return res.status(404).json({
        success: false,
        message: 'Server not found or inactive',
      });
    }

    const data = await prometheusService.getCpuUsage(
      server.ip_address,
      server.prometheus_instance
    );

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// GET /api/monitoring/memory/:serverIp
exports.getMemory = async (req, res, next) => {
  try {
    const server = await getServerByIp(req.params.serverIp);

    if (!server) {
      return res.status(404).json({
        success: false,
        message: 'Server not found or inactive',
      });
    }

    const data = await prometheusService.getMemoryUsage(
      server.ip_address,
      server.prometheus_instance
    );

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// GET /api/monitoring/disk/:serverIp
exports.getDisk = async (req, res, next) => {
  try {
    const server = await getServerByIp(req.params.serverIp);

    if (!server) {
      return res.status(404).json({
        success: false,
        message: 'Server not found or inactive',
      });
    }

    const data = await prometheusService.getDiskUsage(
      server.ip_address,
      server.prometheus_instance
    );

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// GET /api/monitoring/server-status/:serverIp
exports.getServerStatus = async (req, res, next) => {
  try {
    const server = await getServerByIp(req.params.serverIp);

    if (!server) {
      return res.status(404).json({
        success: false,
        message: 'Server not found or inactive',
      });
    }

    const data = await prometheusService.getServerStatus(
      server.ip_address,
      server.prometheus_instance
    );

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// GET /api/monitoring/app-status/:appId
exports.getAppStatus = async (req, res, next) => {
  try {
    const { appId } = req.params;

    // Get application URL from PostgreSQL
    const { rows } = await pool.query(
      'SELECT url FROM applications WHERE id = $1',
      [appId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Application not found',
      });
    }

    const data = await prometheusService.getAppStatus(rows[0].url);

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// GET /api/monitoring/app-response/:appId
exports.getAppResponse = async (req, res, next) => {
  try {
    const { appId } = req.params;

    // Get application URL from PostgreSQL
    const { rows } = await pool.query(
      'SELECT url FROM applications WHERE id = $1',
      [appId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Application not found',
      });
    }

    const data = await prometheusService.getAppResponseTime(rows[0].url);

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// GET /api/monitoring/overview
exports.getOverview = async (req, res, next) => {
  try {
    // Get all active servers from PostgreSQL
    const { rows: servers } = await pool.query(
      `SELECT id, name, ip_address, prometheus_instance, is_active
       FROM servers
       WHERE is_active = true`
    );

    // Get all monitored applications
    const { rows: apps } = await pool.query(
      `SELECT id, name, url, current_status, is_monitored
       FROM applications
       WHERE is_monitored = true`
    );

    // Get unresolved monitoring events
    const { rows: unresolvedEvents } = await pool.query(
      'SELECT COUNT(*) FROM monitoring_events WHERE resolved = false'
    );

    // Get alerts sent in the last 24 hours
    const { rows: recentAlerts } = await pool.query(
      `SELECT COUNT(*)
       FROM alert_history
       WHERE sent_at > NOW() - INTERVAL '24 hours'`
    );

    // Calculate application summary
    const appsUp = apps.filter(
      (app) => app.current_status === 'UP'
    ).length;

    const appsDown = apps.filter(
      (app) => app.current_status === 'DOWN'
    ).length;

    const appsUnknown = apps.filter(
      (app) => app.current_status === 'UNKNOWN'
    ).length;

    res.json({
      success: true,
      data: {
        servers: {
          total: servers.length,
          list: servers,
        },
        applications: {
          total: apps.length,
          up: appsUp,
          down: appsDown,
          unknown: appsUnknown,
          list: apps,
        },
        unresolvedEvents: parseInt(unresolvedEvents[0].count, 10),
        recentAlerts24h: parseInt(recentAlerts[0].count, 10),
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
};