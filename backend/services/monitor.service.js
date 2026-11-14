
// services/monitor.service.js
// Periodic monitoring loop for registered servers and applications.

const { pool } = require('../config/db');
const prometheusService = require('./prometheus.service');
const eventService = require('./event.service');
const emailService = require('./email.service');
const logger = require('../utils/logger');

let intervalHandle = null;
let isCycleRunning = false;
let isStopping = false;
let currentCyclePromise = null;

// ──────────────────────────────────────────────
// Check all monitored applications
// ──────────────────────────────────────────────

async function checkApplications() {
  const { rows: apps } = await pool.query(
    `SELECT a.*, s.ip_address AS server_ip
     FROM applications a
     LEFT JOIN servers s ON a.server_id = s.id
     WHERE a.is_monitored = true`
  );

  for (const app of apps) {
    try {
      const result = await prometheusService.getAppStatus(app.url);
      const currentStatus = result.status;

      if (!['UP', 'DOWN'].includes(currentStatus)) {
        logger.warn(
          `Application "${app.name}" returned ${currentStatus}. Skipping event creation.`
        );
        continue;
      }

      await eventService.updateAppStatus(app.id, currentStatus);

      const description =
        currentStatus === 'DOWN'
          ? `Application "${app.name}" (${app.url}) is unreachable.`
          : `Application "${app.name}" (${app.url}) has recovered.`;

      const { event, stateChanged } = await eventService.recordEvent(
        'application',
        app.id,
        currentStatus,
        description
      );

      if (stateChanged && event) {
        if (currentStatus === 'DOWN') {
          await emailService.sendDownAlert(
            event,
            app.name,
            'Application'
          );
        } else {
          await emailService.sendRecoveryAlert(
            event,
            app.name,
            'Application'
          );
        }
      }
    } catch (err) {
      logger.error(
        `Monitor check failed for application "${app.name}": ${err.message}`
      );
    }
  }
}

// ──────────────────────────────────────────────
// Check all active servers
// ──────────────────────────────────────────────

async function checkServers() {
  const { rows: servers } = await pool.query(
    `SELECT id, name, ip_address, prometheus_instance
     FROM servers
     WHERE is_active = true`
  );

  for (const server of servers) {
    try {
      const result = await prometheusService.getServerStatus(
        server.ip_address,
        server.prometheus_instance
      );

      const currentStatus = result.status;

      if (!['UP', 'DOWN'].includes(currentStatus)) {
        logger.warn(
          `Server "${server.name}" returned ${currentStatus}. Skipping event creation.`
        );
        continue;
      }

      const description =
        currentStatus === 'DOWN'
          ? `Server "${server.name}" (${server.ip_address}) is unreachable.`
          : `Server "${server.name}" (${server.ip_address}) has recovered.`;

      const { event, stateChanged } = await eventService.recordEvent(
        'server',
        server.id,
        currentStatus,
        description
      );

      if (stateChanged && event) {
        if (currentStatus === 'DOWN') {
          await emailService.sendDownAlert(
            event,
            server.name,
            'Server'
          );
        } else {
          await emailService.sendRecoveryAlert(
            event,
            server.name,
            'Server'
          );
        }
      }
    } catch (err) {
      logger.error(
        `Monitor check failed for server "${server.name}": ${err.message}`
      );
    }
  }
}

// ──────────────────────────────────────────────
// Run one monitoring cycle
// ──────────────────────────────────────────────

async function runMonitorCycle() {
  if (isStopping) {
    return;
  }

  if (isCycleRunning) {
    logger.warn(
      'Previous monitoring cycle is still running. Skipping this cycle.'
    );
    return;
  }

  isCycleRunning = true;

  logger.info('Monitor cycle started');

  const startTime = Date.now();

  try {
    await checkServers();
    await checkApplications();
  } catch (err) {
    logger.error(
      'Monitor cycle encountered an error:',
      err.message
    );
  } finally {
    const duration = Date.now() - startTime;

    logger.info(`Monitor cycle completed in ${duration}ms`);

    isCycleRunning = false;
  }
}

// ──────────────────────────────────────────────
// Track a monitoring cycle
// ──────────────────────────────────────────────

function startMonitorCycle() {
  const cyclePromise = runMonitorCycle();

  currentCyclePromise = cyclePromise;

  cyclePromise.finally(() => {
    if (currentCyclePromise === cyclePromise) {
      currentCyclePromise = null;
    }
  });

  return cyclePromise;
}

// ──────────────────────────────────────────────
// Start periodic monitoring
// ──────────────────────────────────────────────

function start() {
  if (intervalHandle) {
    logger.warn('Monitor loop is already running.');
    return;
  }

  if (isStopping) {
    logger.warn('Monitor loop cannot start during shutdown.');
    return;
  }

  const configuredInterval = parseInt(
    process.env.MONITOR_INTERVAL_MS,
    10
  );

  const interval =
    Number.isFinite(configuredInterval) && configuredInterval > 0
      ? configuredInterval
      : 60000;

  logger.info(`Starting monitor loop (interval: ${interval}ms)`);

  // Run the first monitoring cycle immediately.
  startMonitorCycle();

  // Run subsequent cycles at the configured interval.
  intervalHandle = setInterval(() => {
    if (isStopping) {
      return;
    }

    if (currentCyclePromise) {
      logger.warn(
        'Previous monitoring cycle is still running. Skipping this cycle.'
      );
      return;
    }

    startMonitorCycle();
  }, interval);
}

// ──────────────────────────────────────────────
// Stop periodic monitoring
// ──────────────────────────────────────────────

async function stop() {
  if (isStopping) {
    if (currentCyclePromise) {
      await currentCyclePromise;
    }
    return;
  }

  isStopping = true;

  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }

  logger.info(
    'Monitor loop stopped. Waiting for active cycle to finish.'
  );

  if (currentCyclePromise) {
    await currentCyclePromise;
  }

  logger.info('All monitoring cycles completed.');
}

// ──────────────────────────────────────────────
// Exports
// ──────────────────────────────────────────────

module.exports = {
  start,
  stop,
  runMonitorCycle,
  checkServers,
  checkApplications,
};
