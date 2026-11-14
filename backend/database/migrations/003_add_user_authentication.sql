-- ============================================================
-- Server Monitoring System — User Authentication
-- Migration: 003_add_user_authentication.sql
-- ============================================================

-- Single-user authentication table for administrator access.
-- Only one shared admin account is used by all employees.

CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    username        VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    created_at      TIMESTAMPTZ  DEFAULT NOW()
);
