// config/prometheus.js
// Prometheus HTTP API base URL and helper to build query paths.

const PROMETHEUS_URL = process.env.PROMETHEUS_URL || '';

/**
 * Whether a real Prometheus instance is configured.
 * When false the service layer returns mock data.
 */
const isConfigured = () => Boolean(PROMETHEUS_URL);

/**
 * Build the full URL for an instant query.
 * @param {string} query  PromQL expression
 * @returns {string}
 */
const queryUrl = (query) =>
  `${PROMETHEUS_URL}/api/v1/query?query=${encodeURIComponent(query)}`;

/**
 * Build the full URL for a range query.
 * @param {string} query  PromQL expression
 * @param {string} start  RFC-3339 or Unix timestamp
 * @param {string} end    RFC-3339 or Unix timestamp
 * @param {string} step   Duration string, e.g. '15s'
 * @returns {string}
 */
const queryRangeUrl = (query, start, end, step = '15s') =>
  `${PROMETHEUS_URL}/api/v1/query_range?query=${encodeURIComponent(query)}&start=${start}&end=${end}&step=${step}`;

module.exports = { PROMETHEUS_URL, isConfigured, queryUrl, queryRangeUrl };
