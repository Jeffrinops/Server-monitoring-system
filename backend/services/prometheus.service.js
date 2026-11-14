// services/prometheus.service.js
// Queries the Prometheus HTTP API for server and application metrics.
// Falls back to mock data when PROMETHEUS_URL is not set.

const axios = require('axios');
const promConfig = require('../config/prometheus');
const logger = require('../utils/logger');

// ──────────────────────────────────────────────
// Mock data generator
// ──────────────────────────────────────────────

function mockMetric(min, max, decimals = 2) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

const mockData = {
  cpu: (ip) => ({
    server: ip,
    cpuUsagePercent: mockMetric(5, 85),
    timestamp: new Date().toISOString(),
    mock: true,
  }),

  memory: (ip) => ({
    server: ip,
    memoryUsagePercent: mockMetric(30, 90),
    memoryTotalBytes: 8 * 1024 ** 3,
    memoryUsedBytes: Math.round(mockMetric(2, 7) * 1024 ** 3),
    timestamp: new Date().toISOString(),
    mock: true,
  }),

  disk: (ip) => ({
    server: ip,
    disks: [
      {
        mountpoint: '/',
        usagePercent: mockMetric(20, 80),
        totalBytes: 100 * 1024 ** 3,
        usedBytes: Math.round(mockMetric(20, 80) * 1024 ** 3),
      },
    ],
    timestamp: new Date().toISOString(),
    mock: true,
  }),

  serverStatus: (ip) => ({
    server: ip,
    status: Math.random() > 0.1 ? 'UP' : 'DOWN',
    uptime: mockMetric(1000, 500000, 0),
    timestamp: new Date().toISOString(),
    mock: true,
  }),

  appStatus: (url) => ({
    url,
    status: Math.random() > 0.1 ? 'UP' : 'DOWN',
    statusCode: Math.random() > 0.1 ? 200 : 0,
    timestamp: new Date().toISOString(),
    mock: true,
  }),

  appResponseTime: (url) => ({
    url,
    responseTimeMs: mockMetric(50, 2000, 0),
    timestamp: new Date().toISOString(),
    mock: true,
  }),
};

// ──────────────────────────────────────────────
// Real Prometheus queries
// ──────────────────────────────────────────────

async function promQuery(query) {
  const url = promConfig.queryUrl(query);

  const { data } = await axios.get(url, {
    timeout: 10000,
  });

  if (data.status !== 'success') {
    throw new Error(`Prometheus query failed: ${data.error || 'unknown'}`);
  }

  return data.data.result;
}

function scalarValue(result, index = 0) {
  const rawValue = result?.[index]?.value?.[1];

  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return null;
  }

  const value = Number(rawValue);

  return Number.isFinite(value) ? value : null;
}

// ──────────────────────────────────────────────
// Server monitoring
// ──────────────────────────────────────────────

// CPU Usage
async function getCpuUsage(serverIp, prometheusInstance) {
  if (!promConfig.isConfigured()) {
    return mockData.cpu(serverIp);
  }

  if (!prometheusInstance) {
    throw new Error('Prometheus instance is not configured for this server');
  }

  try {
    const query = `
      100 - (
        avg by(instance) (
          rate(node_cpu_seconds_total{
            job="company-servers",
            mode="idle",
            instance="${prometheusInstance}"
          }[5m])
        ) * 100
      )
    `;

    const result = await promQuery(query);
    const cpuValue = scalarValue(result);

    return {
      server: serverIp,
      cpuUsagePercent:
        cpuValue !== null ? parseFloat(cpuValue.toFixed(2)) : null,
      timestamp: new Date().toISOString(),
      mock: false,
    };
  } catch (err) {
    logger.error(`Prometheus CPU query failed for ${serverIp}:`, err.message);
    throw err;
  }
}

// Memory Usage
async function getMemoryUsage(serverIp, prometheusInstance) {
  if (!promConfig.isConfigured()) {
    return mockData.memory(serverIp);
  }

  if (!prometheusInstance) {
    throw new Error('Prometheus instance is not configured for this server');
  }

  try {
    const totalQuery = `
      node_memory_MemTotal_bytes{
        job="company-servers",
        instance="${prometheusInstance}"
      }
    `;

    const availQuery = `
      node_memory_MemAvailable_bytes{
        job="company-servers",
        instance="${prometheusInstance}"
      }
    `;

    const [totalResult, availResult] = await Promise.all([
      promQuery(totalQuery),
      promQuery(availQuery),
    ]);

    const total = scalarValue(totalResult);
    const avail = scalarValue(availResult);

    const used =
      total !== null && avail !== null ? total - avail : null;

    const percent =
      total !== null && total > 0 && used !== null
        ? parseFloat(((used / total) * 100).toFixed(2))
        : null;

    return {
      server: serverIp,
      memoryUsagePercent: percent,
      memoryTotalBytes: total,
      memoryUsedBytes: used,
      timestamp: new Date().toISOString(),
      mock: false,
    };
  } catch (err) {
    logger.error(`Prometheus memory query failed for ${serverIp}:`, err.message);
    throw err;
  }
}

// Disk Usage
async function getDiskUsage(serverIp, prometheusInstance) {
  if (!promConfig.isConfigured()) {
    return mockData.disk(serverIp);
  }

  if (!prometheusInstance) {
    throw new Error('Prometheus instance is not configured for this server');
  }

  try {
    const query = `
      100 - (
        (
          node_filesystem_avail_bytes{
            job="company-servers",
            instance="${prometheusInstance}",
            fstype!~"tmpfs|overlay"
          }
          /
          node_filesystem_size_bytes{
            job="company-servers",
            instance="${prometheusInstance}",
            fstype!~"tmpfs|overlay"
          }
        ) * 100
      )
    `;

    const result = await promQuery(query);

    const disks = (result || []).map((r) => ({
      mountpoint: r.metric.mountpoint || 'unknown',
      usagePercent: parseFloat(parseFloat(r.value[1]).toFixed(2)),
    }));

    return {
      server: serverIp,
      disks,
      timestamp: new Date().toISOString(),
      mock: false,
    };
  } catch (err) {
    logger.error(`Prometheus disk query failed for ${serverIp}:`, err.message);
    throw err;
  }
}

// Server Status
async function getServerStatus(serverIp, prometheusInstance) {
  if (!promConfig.isConfigured()) {
    return mockData.serverStatus(serverIp);
  }

  if (!prometheusInstance) {
    throw new Error('Prometheus instance is not configured for this server');
  }

  try {
    const query = `
      up{
        job="company-servers",
        instance="${prometheusInstance}"
      }
    `;

    const result = await promQuery(query);

    const val = scalarValue(result);

    let status = 'UNKNOWN';

    if (val === 1) {
      status = 'UP';
    } else if (val === 0) {
      status = 'DOWN';
    }

    return {
      server: serverIp,
      status,
      timestamp: new Date().toISOString(),
      mock: false,
    };
  } catch (err) {
    logger.error(
      `Prometheus server status query failed for ${serverIp}:`,
      err.message
    );
    throw err;
  }
}

// ──────────────────────────────────────────────
// Application monitoring
// ──────────────────────────────────────────────

// Application Status
async function getAppStatus(targetUrl) {
  if (!promConfig.isConfigured()) {
    return mockData.appStatus(targetUrl);
  }

  try {
    const query = `
      probe_success{
        job="company-apps",
        instance="${targetUrl}"
      }
    `;

    const result = await promQuery(query);
    const val = scalarValue(result);

    const codeQuery = `
      probe_http_status_code{
        job="company-apps",
        instance="${targetUrl}"
      }
    `;

    const codeResult = await promQuery(codeQuery);
    const code = scalarValue(codeResult);

    let status = 'UNKNOWN';

    if (val === 1) {
      status = 'UP';
    } else if (val === 0) {
      status = 'DOWN';
    }

    return {
      url: targetUrl,
      status,
      statusCode: code,
      timestamp: new Date().toISOString(),
      mock: false,
    };
  } catch (err) {
    logger.error(
      `Prometheus app status query failed for ${targetUrl}:`,
      err.message
    );
    throw err;
  }
}

// Application Response Time
async function getAppResponseTime(targetUrl) {
  if (!promConfig.isConfigured()) {
    return mockData.appResponseTime(targetUrl);
  }

  try {
    const query = `
      sum(
        probe_http_duration_seconds{
          job="company-apps",
          instance="${targetUrl}"
        }
      )
    `;

    const result = await promQuery(query);
    const seconds = scalarValue(result);

    return {
      url: targetUrl,
      responseTimeMs:
        seconds !== null ? Math.round(seconds * 1000) : null,
      timestamp: new Date().toISOString(),
      mock: false,
    };
  } catch (err) {
    logger.error(
      `Prometheus response-time query failed for ${targetUrl}:`,
      err.message
    );
    throw err;
  }
}

// ──────────────────────────────────────────────
// Exports
// ──────────────────────────────────────────────

module.exports = {
  getCpuUsage,
  getMemoryUsage,
  getDiskUsage,
  getServerStatus,
  getAppStatus,
  getAppResponseTime,
};