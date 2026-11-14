// server.js
// Entry point for the Server Monitoring System backend.
// Loads env → connects DB → runs migrations → mounts routes → starts monitor loop.

require('dotenv').config();

const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');

const logger = require('./utils/logger');
const { testConnection, pool } = require('./config/db');
const { runMigrations } = require('./database/migrate');
const errorHandler = require('./middleware/errorHandler');
const monitorService = require('./services/monitor.service');
const { regenerateTargets } = require('./services/prometheus-target.service');

// Route imports
const serverRoutes = require('./routes/server.routes');
const applicationRoutes = require('./routes/application.routes');
const eventRoutes = require('./routes/event.routes');
const alertRoutes = require('./routes/alert.routes');
const monitoringRoutes = require('./routes/monitoring.routes');
const authRoutes = require('./routes/auth.routes');
const { requireAuth } = require('./middleware/auth');
const { seedAdminAccount } = require('./services/auth.service');

// Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Shutdown state
let server = null;
let isShuttingDown = false;

// Global middleware
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server Monitoring System API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Public API routes
app.use('/api/auth', authRoutes);

// Protected API routes
app.use('/api/servers', requireAuth, serverRoutes);
app.use('/api/applications', requireAuth, applicationRoutes);
app.use('/api/events', requireAuth, eventRoutes);
app.use('/api/alerts', requireAuth, alertRoutes);
app.use('/api/monitoring', requireAuth, monitoringRoutes);

// 404 fallback
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Error handler
app.use(errorHandler);

// Bootstrap
async function bootstrap() {
  try {
    // 1. Test database connection
    const dbOk = await testConnection();

    if (!dbOk) {
      throw new Error(
        'Database connection failed. Backend cannot start.'
      );
    }

    // 2. Run pending migrations
    await runMigrations();

    // 3. Seed initial admin account
    await seedAdminAccount();

    // 4. Start Express server
    server = app.listen(PORT, () => {
      logger.info(`SMS Backend running on http://localhost:${PORT}`);
      logger.info(`Environment : ${process.env.NODE_ENV || 'development'}`);
      logger.info(`Prometheus  : ${process.env.PROMETHEUS_URL || 'MOCK MODE'}`);
      logger.info(`SMTP        : ${process.env.SMTP_USER || 'NOT CONFIGURED'}`);
    });

    // 5. Generate initial Prometheus targets
    try {
      const result = await regenerateTargets();

      logger.info(
        `Initial Prometheus targets generated — servers: ${result.servers.count}, apps: ${result.applications.count}`
      );
    } catch (err) {
      logger.error(
        'Initial Prometheus target generation failed:',
        err.message
      );
    }

    // 6. Start monitoring loop
    monitorService.start();

  } catch (err) {
    logger.error('Failed to start server:', err);

    try {
      await pool.end();
    } catch (dbError) {
      logger.error('Failed to close database pool:', dbError);
    }

    process.exitCode = 1;
  }
}

// Graceful shutdown
async function gracefulShutdown(signal) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  logger.info(`${signal} received — starting graceful shutdown`);

  try {
    // 1. Stop monitoring and wait for active cycle
    await monitorService.stop();

    // 2. Stop accepting new HTTP requests
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });

      logger.info('HTTP server closed');
    }

    // 3. Close PostgreSQL connection pool
    await pool.end();

    logger.info('PostgreSQL connection pool closed');
    logger.info('Graceful shutdown complete');

  } catch (err) {
    logger.error('Graceful shutdown failed:', err);
    process.exitCode = 1;
  }
}

// Process signal handlers
process.on('SIGTERM', () => {
  gracefulShutdown('SIGTERM');
});

process.on('SIGINT', () => {
  gracefulShutdown('SIGINT');
});

// Start application
bootstrap();

module.exports = app;