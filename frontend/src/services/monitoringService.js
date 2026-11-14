// services/monitoringService.js
// Integrates with backend /api/monitoring endpoints

import apiClient from './api';

export const monitoringService = {
  /**
   * Get dashboard overview summary
   * GET /api/monitoring/overview
   */
  async getOverview() {
    const response = await apiClient.get('/monitoring/overview');
    return response.data;
  },

  /**
   * Get server UP/DOWN status from Prometheus/mock
   * GET /api/monitoring/server-status/:serverIp
   */
  async getServerStatus(serverIp) {
    const response = await apiClient.get(`/monitoring/server-status/${encodeURIComponent(serverIp)}`);
    return response.data;
  },

  /**
   * Get application status from Blackbox probe
   * GET /api/monitoring/app-status/:appId
   */
  async getAppStatus(appId) {
    const response = await apiClient.get(`/monitoring/app-status/${appId}`);
    return response.data;
  },

  /**
   * Check backend health
   * GET /api/health
   */
  async getHealth() {
    const response = await apiClient.get('/health');
    return response.data;
  },
};

export default monitoringService;

