-- ============================================================
-- Server Monitoring System — Initial Schema
-- Migration: 001_initial_schema.sql
-- ============================================================

-- 1. Servers table
CREATE TABLE IF NOT EXISTS servers (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    ip_address      VARCHAR(45)  NOT NULL UNIQUE,
    description     TEXT,
    is_active       BOOLEAN      DEFAULT true,
    created_at      TIMESTAMPTZ  DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  DEFAULT NOW()
);

-- 2. Applications table
CREATE TABLE IF NOT EXISTS applications (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    url             VARCHAR(500) NOT NULL,
    description     TEXT,
    server_id       INTEGER REFERENCES servers(id) ON DELETE SET NULL,
    is_monitored    BOOLEAN      DEFAULT true,
    current_status  VARCHAR(10)  DEFAULT 'UNKNOWN',
    created_at      TIMESTAMPTZ  DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  DEFAULT NOW()
);

-- 3. Monitoring events table
CREATE TABLE IF NOT EXISTS monitoring_events (
    id              SERIAL PRIMARY KEY,
    event_type      VARCHAR(50)  NOT NULL
                        CHECK (event_type IN ('APP_DOWN','APP_UP','SERVER_DOWN','SERVER_UP')),
    description     TEXT,
    server_id       INTEGER REFERENCES servers(id) ON DELETE CASCADE,
    application_id  INTEGER REFERENCES applications(id) ON DELETE CASCADE,
    resolved        BOOLEAN      DEFAULT false,
    created_at      TIMESTAMPTZ  DEFAULT NOW()
);

-- 4. Alert history table
CREATE TABLE IF NOT EXISTS alert_history (
    id              SERIAL PRIMARY KEY,
    event_id        INTEGER REFERENCES monitoring_events(id) ON DELETE SET NULL,
    alert_type      VARCHAR(50)  NOT NULL
                        CHECK (alert_type IN ('DOWN_ALERT','RECOVERY_ALERT')),
    recipient_email VARCHAR(255) NOT NULL,
    subject         VARCHAR(500),
    body            TEXT,
    status          VARCHAR(20)  DEFAULT 'SENT',
    sent_at         TIMESTAMPTZ  DEFAULT NOW()
);

-- 5. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_events_server      ON monitoring_events(server_id);
CREATE INDEX IF NOT EXISTS idx_events_application ON monitoring_events(application_id);
CREATE INDEX IF NOT EXISTS idx_events_type        ON monitoring_events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_created     ON monitoring_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_event       ON alert_history(event_id);
CREATE INDEX IF NOT EXISTS idx_apps_server        ON applications(server_id);

-- 6. Function + trigger to auto-update `updated_at`
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_servers_updated_at ON servers;
CREATE TRIGGER trg_servers_updated_at
    BEFORE UPDATE ON servers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_applications_updated_at ON applications;
CREATE TRIGGER trg_applications_updated_at
    BEFORE UPDATE ON applications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
