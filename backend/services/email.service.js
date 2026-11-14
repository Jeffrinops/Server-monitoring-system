
// services/email.service.js
// Sends email alerts via Nodemailer and records them in alert_history.
// Prevents duplicate successful emails for the same event.

const { getTransporter } = require('../config/email');
const { pool } = require('../config/db');
const logger = require('../utils/logger');

// ──────────────────────────────────────────────
// Check whether an alert was already sent
// ──────────────────────────────────────────────

async function wasAlertAlreadySent(eventId, alertType) {
  const { rows } = await pool.query(
    `SELECT id
     FROM alert_history
     WHERE event_id = $1
       AND alert_type = $2
       AND status = 'SENT'
     LIMIT 1`,
    [eventId, alertType]
  );

  return rows.length > 0;
}

// ──────────────────────────────────────────────
// Save alert record in PostgreSQL
// ──────────────────────────────────────────────

async function saveAlertRecord(
  eventId,
  alertType,
  recipient,
  subject,
  body,
  status = 'SENT'
) {
  const { rows } = await pool.query(
    `INSERT INTO alert_history
      (event_id, alert_type, recipient_email, subject, body, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [eventId, alertType, recipient, subject, body, status]
  );

  return rows[0];
}

// ──────────────────────────────────────────────
// Common email sending function
// ──────────────────────────────────────────────

async function sendAlertEmail(
  event,
  entityName,
  entityType,
  alertType,
  subject,
  body
) {
  // Prevent duplicate successful emails
  const alreadySent = await wasAlertAlreadySent(event.id, alertType);

  if (alreadySent) {
    logger.debug(
      `${alertType} already sent for event #${event.id} — skipping`
    );
    return null;
  }

  const transporter = getTransporter();
  const recipient = process.env.ALERT_TO_EMAIL || 'admin@localhost';

  let status = 'SENT';

  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.ALERT_FROM_EMAIL || 'sms@localhost',
        to: recipient,
        subject,
        text: body,
      });

      logger.info(
        `${alertType} email sent to ${recipient} for ${entityType} "${entityName}"`
      );
    } catch (err) {
      status = 'FAILED';

      logger.error(
        `Failed to send ${alertType} email for ${entityType} "${entityName}":`,
        err.message
      );
    }
  } else {
    status = 'SKIPPED';

    logger.warn(
      `SMTP not configured — ${alertType} for ${entityType} "${entityName}" was not sent`
    );
  }

  // Record SENT, FAILED or SKIPPED status
  return saveAlertRecord(
    event.id,
    alertType,
    recipient,
    subject,
    body,
    status
  );
}

// ──────────────────────────────────────────────
// Send DOWN alert
// ──────────────────────────────────────────────

async function sendDownAlert(event, entityName, entityType) {
  const subject = `ALERT: ${entityType} "${entityName}" is DOWN`;

  const body = `
Server Monitoring System Alert
================================

Status:       DOWN
Type:         ${entityType}
Name:         ${entityName}
Event ID:     ${event.id}
Detected at:  ${event.created_at}

Description:  ${event.description || 'N/A'}

Please investigate immediately.

---
This is an automated alert from the Server Monitoring System.
  `.trim();

  return sendAlertEmail(
    event,
    entityName,
    entityType,
    'DOWN_ALERT',
    subject,
    body
  );
}

// ──────────────────────────────────────────────
// Send RECOVERY alert
// ──────────────────────────────────────────────

async function sendRecoveryAlert(event, entityName, entityType) {
  const subject = `RECOVERED: ${entityType} "${entityName}" is back UP`;

  const body = `
Server Monitoring System Recovery Notice
==========================================

Status:        UP
Type:          ${entityType}
Name:          ${entityName}
Event ID:      ${event.id}
Recovered at:  ${event.created_at}

Description:   ${event.description || 'Service has recovered.'}

---
This is an automated alert from the Server Monitoring System.
  `.trim();

  return sendAlertEmail(
    event,
    entityName,
    entityType,
    'RECOVERY_ALERT',
    subject,
    body
  );
}

// ──────────────────────────────────────────────
// Exports
// ──────────────────────────────────────────────

module.exports = {
  sendDownAlert,
  sendRecoveryAlert,
};
