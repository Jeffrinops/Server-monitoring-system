// services/event.service.js
// Creates monitoring events (DOWN / UP) with deduplication logic.
// A new event is only created when the state *changes*.

const { pool } = require('../config/db');
const logger = require('../utils/logger');

/**
 * Get the latest unresolved event for a given entity.
 * @param {'server'|'application'} entityType
 * @param {number} entityId
 * @returns {object|null} The latest unresolved event, or null.
 */
async function getLatestUnresolvedEvent(entityType, entityId) {
  const column = entityType === 'server' ? 'server_id' : 'application_id';
  const downType = entityType === 'server' ? 'SERVER_DOWN' : 'APP_DOWN';

  const { rows } = await pool.query(
    `SELECT * FROM monitoring_events
     WHERE ${column} = $1 AND event_type = $2 AND resolved = false
     ORDER BY created_at DESC LIMIT 1`,
    [entityId, downType]
  );
  return rows[0] || null;
}

/**
 * Record an event only if there is a genuine state change.
 *
 * Logic:
 *  - If current status = DOWN and no unresolved DOWN event exists → create DOWN event.
 *  - If current status = UP and an unresolved DOWN event exists → mark it resolved + create UP event.
 *  - Otherwise → no-op (prevents duplicate events).
 *
 * @param {'server'|'application'} entityType
 * @param {number} entityId
 * @param {'UP'|'DOWN'} currentStatus
 * @param {string} description
 * @returns {{ event: object|null, stateChanged: boolean }}
 */
async function recordEvent(entityType, entityId, currentStatus, description = '') {
  const isDown = currentStatus === 'DOWN';
  const unresolvedEvent = await getLatestUnresolvedEvent(entityType, entityId);

  // ── DOWN detected ──
  if (isDown && !unresolvedEvent) {
    const eventType = entityType === 'server' ? 'SERVER_DOWN' : 'APP_DOWN';
    const column = entityType === 'server' ? 'server_id' : 'application_id';

    const { rows } = await pool.query(
      `INSERT INTO monitoring_events (event_type, description, ${column}, resolved)
       VALUES ($1, $2, $3, false) RETURNING *`,
      [eventType, description, entityId]
    );
    logger.warn(`Event created: ${eventType} for ${entityType} #${entityId}`);
    return { event: rows[0], stateChanged: true };
  }

  // ── RECOVERY detected ──
  if (!isDown && unresolvedEvent) {
    // Resolve the existing DOWN event
    await pool.query(
      `UPDATE monitoring_events SET resolved = true WHERE id = $1`,
      [unresolvedEvent.id]
    );

    const eventType = entityType === 'server' ? 'SERVER_UP' : 'APP_UP';
    const column = entityType === 'server' ? 'server_id' : 'application_id';

    const { rows } = await pool.query(
      `INSERT INTO monitoring_events (event_type, description, ${column}, resolved)
       VALUES ($1, $2, $3, true) RETURNING *`,
      [eventType, description, entityId]
    );
    logger.info(`Event created: ${eventType} for ${entityType} #${entityId} — recovered`);
    return { event: rows[0], stateChanged: true };
  }

  // ── No state change ──
  return { event: null, stateChanged: false };
}

/**
 * Update application current_status column.
 */
async function updateAppStatus(appId, status) {
  await pool.query(
    `UPDATE applications SET current_status = $1 WHERE id = $2`,
    [status, appId]
  );
}

module.exports = { recordEvent, getLatestUnresolvedEvent, updateAppStatus };
