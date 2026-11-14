// config/email.js
// Nodemailer transporter configuration.
// SMTP credentials are pulled from environment variables — never hard-coded.

const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

let transporter = null;

/**
 * Returns (and lazily creates) the Nodemailer transport.
 * Returns null when SMTP is not configured — the email service should
 * log a warning and skip sending in that case.
 */
function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    logger.warn('SMTP not configured — email alerts disabled');
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user, pass },
  });

  logger.info('Nodemailer transporter created ✔');
  return transporter;
}

module.exports = { getTransporter };
