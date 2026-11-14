// services/applicationService.js
// Integrates with backend /api/applications endpoints

import apiClient from './api';

export const applicationService = {
  /**
   * List all registered applications
   * GET /api/applications
   */
  async getAll() {
    const response = await apiClient.get('/applications');
    return response.data;
  },

  /**
   * Get application by ID
   * GET /api/applications/:id
   */
  async getById(id) {
    const response = await apiClient.get(`/applications/${id}`);
    return response.data;
  },

  /**
   * Register a new application
   * POST /api/applications
   * Body: { name, url, description, server_id, is_monitored }
   */
  async create(appData) {
    const payload = {
      name: appData.name?.trim(),
      url: appData.url?.trim(),
      description: appData.description?.trim() || null,
      server_id: appData.server_id ? parseInt(appData.server_id, 10) : null,
      is_monitored: typeof appData.is_monitored === 'boolean' ? appData.is_monitored : true,
    };
    const response = await apiClient.post('/applications', payload);
    return response.data;
  },

  /**
   * Update an existing application
   * PUT /api/applications/:id
   * Body: { name, url, description, server_id, is_monitored, current_status }
   */
  async update(id, appData) {
    const payload = {
      name: appData.name?.trim(),
      url: appData.url?.trim(),
      description: appData.description?.trim(),
      server_id: appData.server_id ? parseInt(appData.server_id, 10) : null,
      is_monitored: typeof appData.is_monitored === 'boolean' ? appData.is_monitored : undefined,
      current_status: appData.current_status || undefined,
    };
    const response = await apiClient.put(`/applications/${id}`, payload);
    return response.data;
  },

  /**
   * Toggle monitoring status
   * PUT /api/applications/:id
   */
  async toggleMonitored(id, currentStatus) {
    const response = await apiClient.put(`/applications/${id}`, {
      is_monitored: !currentStatus,
    });
    return response.data;
  },

  /**
   * Delete application by ID
   * DELETE /api/applications/:id
   */
  async remove(id) {
    const response = await apiClient.delete(`/applications/${id}`);
    return response.data;
  },
};

export default applicationService;

