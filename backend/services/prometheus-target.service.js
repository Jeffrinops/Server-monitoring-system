// services/prometheus-target.service.js
// Generates Prometheus file_sd_configs JSON target files from PostgreSQL.
// Called after server/application CRUD operations and on backend startup.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pool } = require('../config/db');
const logger = require('../utils/logger');

// ──────────────────────────────────────────────
// Configuration
// ──────────────────────────────────────────────

// Target directory — configurable via env for Docker compatibility.
// Default: <project-root>/prometheus/targets
const TARGETS_DIR = process.env.PROMETHEUS_TARGETS_DIR
  || path.join(__dirname, '..', 'prometheus', 'targets');

const SERVERS_FILE = path.join(TARGETS_DIR, 'servers.json');
const APPLICATIONS_FILE = path.join(TARGETS_DIR, 'applications.json');

// ──────────────────────────────────────────────
// Ensure target directory exists
// ──────────────────────────────────────────────

function ensureTargetDir() {
  if (!fs.existsSync(TARGETS_DIR)) {
    fs.mkdirSync(TARGETS_DIR, { recursive: true });
    logger.info(`Created Prometheus targets directory: ${TARGETS_DIR}`);
  }
}

// ──────────────────────────────────────────────
// Safe file writing with atomic rename
// ──────────────────────────────────────────────

/**
 * Writes JSON content atomically: write to temp file, then rename.
 * Skips write if the file already contains identical content.
 *
 * @param {string} filePath  Destination path
 * @param {Array}  data      JSON-serializable array
 * @returns {boolean} true if file was updated, false if unchanged
 */
function safeWriteJson(filePath, data) {
  const json = JSON.stringify(data, null, 2) + '\n';
  const newHash = crypto.createHash('md5').update(json).digest('hex');

  // Check if existing file has the same content
  if (fs.existsSync(filePath)) {
    try {
      const existing = fs.readFileSync(filePath, 'utf8');
      const existingHash = crypto.createHash('md5').update(existing).digest('hex');
      if (newHash === existingHash) {
        return false; // No change — skip write
      }
    } catch {
      // File unreadable — proceed with write
    }
  }

  // Write to temp file first, then atomic rename
  const tmpPath = filePath + '.tmp';
  fs.writeFileSync(tmpPath, json, 'utf8');
  fs.renameSync(tmpPath, filePath);

  return true; // File was updated
}

// ──────────────────────────────────────────────
// Generate server targets
// ──────────────────────────────────────────────

/**
 * Reads active servers from PostgreSQL and generates servers.json.
 * Uses the prometheus_instance column as the scrape target.
 */
async function generateServerTargets() {
  const { rows: servers } = await pool.query(
    `SELECT name, ip_address, prometheus_instance
     FROM servers
     WHERE is_active = true
     ORDER BY id`
  );

  const targets = servers
    .filter((s) => s.prometheus_instance) // Only servers with a configured metrics endpoint
    .map((s) => ({
      targets: [s.prometheus_instance],
      labels: {
        server_name: s.name,
        server_ip: s.ip_address,
      },
    }));

  return targets;
}

// ──────────────────────────────────────────────
// Generate application targets
// ──────────────────────────────────────────────

/**
 * Reads monitored applications (with active servers) from PostgreSQL
 * and generates applications.json.
 */
async function generateApplicationTargets() {
  const { rows: apps } = await pool.query(
    `SELECT a.name AS app_name, a.url,
            COALESCE(s.name, 'Unassigned') AS server_name
     FROM applications a
     LEFT JOIN servers s ON a.server_id = s.id
     WHERE a.is_monitored = true
       AND (s.is_active = true OR a.server_id IS NULL)
     ORDER BY a.id`
  );

  const targets = apps.map((app) => ({
    targets: [app.url],
    labels: {
      app_name: app.app_name,
      server_name: app.server_name,
    },
  }));

  return targets;
}

// ──────────────────────────────────────────────
// Main: regenerate all target files
// ──────────────────────────────────────────────

/**
 * Regenerates both servers.json and applications.json.
 * Called after any server/application CRUD operation and on startup.
 */
async function regenerateTargets() {
  logger.info('Prometheus target generation started');

  try {
    ensureTargetDir();

    const [serverTargets, appTargets] = await Promise.all([
      generateServerTargets(),
      generateApplicationTargets(),
    ]);

    const serversUpdated = safeWriteJson(SERVERS_FILE, serverTargets);
    const appsUpdated = safeWriteJson(APPLICATIONS_FILE, appTargets);

    if (serversUpdated) {
      logger.info(`Prometheus servers.json updated — ${serverTargets.length} target(s)`);
    } else {
      logger.debug(`Prometheus servers.json unchanged — ${serverTargets.length} target(s)`);
    }

    if (appsUpdated) {
      logger.info(`Prometheus applications.json updated — ${appTargets.length} target(s)`);
    } else {
      logger.debug(`Prometheus applications.json unchanged — ${appTargets.length} target(s)`);
    }

    return {
      servers: { count: serverTargets.length, updated: serversUpdated },
      applications: { count: appTargets.length, updated: appsUpdated },
    };
  } catch (err) {
    logger.error('Prometheus target generation failed:', err.message);
    throw err;
  }
}

// ──────────────────────────────────────────────
// Exports
// ──────────────────────────────────────────────

module.exports = {
  regenerateTargets,
  generateServerTargets,
  generateApplicationTargets,
  TARGETS_DIR,
};

