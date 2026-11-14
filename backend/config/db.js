// config/db.js
// PostgreSQL connection pool using the 'pg' package.
// All database queries go through this shared pool.

const { Pool } = require('pg');
const logger = require('../utils/logger');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'sms_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20,               // max connections in pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error', err);
});

/**
 * Test DB connectivity — called once at startup.
 */
async function testConnection() {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    logger.info(`PostgreSQL connected ✔  (${result.rows[0].now})`);
    return true;
  } catch (err) {
    logger.error('PostgreSQL connection failed ✘', err.message);
    return false;
  }
}

module.exports = { pool, testConnection };
