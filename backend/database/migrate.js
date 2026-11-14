// database/migrate.js
// Simple migration runner — reads SQL files from the migrations/ folder
// and executes them in alphabetical order.
// Tracks applied migrations in a `_migrations` table.

const fs = require('fs');
const path = require('path');

// Load environment variables FIRST
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Import database connection AFTER loading .env
const { pool } = require('../config/db');
const logger = require('../utils/logger');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

/**
 * Ensure the _migrations tracking table exists.
 */
async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id   SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
}

/**
 * Run all pending migrations.
 */
async function runMigrations() {
  await ensureMigrationsTable();

  // Get already applied
  const { rows: applied } = await pool.query('SELECT name FROM _migrations ORDER BY name');
  const appliedSet = new Set(applied.map((r) => r.name));

  // Get migration files
  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  let count = 0;
  for (const file of files) {
    if (appliedSet.has(file)) {
      logger.debug(`Migration already applied: ${file}`);
      continue;
    }

    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf-8');
    logger.info(`Running migration: ${file}`);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO _migrations (name) VALUES ($1)', [file]);
      await client.query('COMMIT');
      count++;
      logger.info(`Migration applied: ${file} ✔`);
    } catch (err) {
      await client.query('ROLLBACK');
      logger.error(`Migration failed: ${file}`, err);
      throw err;
    } finally {
      client.release();
    }
  }

  if (count === 0) {
    logger.info('No pending migrations');
  } else {
    logger.info(`${count} migration(s) applied successfully`);
  }
}

module.exports = { runMigrations };

// Allow running directly: node database/migrate.js
if (require.main === module) {
  runMigrations()
    .then(() => {
      logger.info('Migration runner complete');
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Migration runner failed', err);
      process.exit(1);
    });
}
