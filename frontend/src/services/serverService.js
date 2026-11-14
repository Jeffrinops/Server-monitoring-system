// services/serverService.js
// Integrates with backend /api/servers endpoints

import apiClient from './api';

export const serverService = {
  /**
   * List all registered servers
   * GET /api/servers
   */
  async getAll() {
    const response = await apiClient.get('/servers');
    return response.data;
  },

  /**
   * Get server by ID
   * GET /api/servers/:id
   */
  async getById(id) {
    const response = await apiClient.get(`/servers/${id}`);
    return response.data;
  },

  /**
   * Register a new server
   * POST /api/servers
   * Body: { name, ip_address, description }
   */
  async create(serverData) {
    // Backend takes name, ip_address, description
    const payload = {
      name: serverData.name?.trim(),
      ip_address: serverData.ip_address?.trim(),
      description: serverData.description?.trim() || null,
    };
    const response = await apiClient.post('/servers', payload);

    // If user specified is_active: false on create, update it since POST defaults to true
    if (serverData.is_active === false && response.data?.data?.id) {
      const updated = await apiClient.put(`/servers/${response.data.data.id}`, {
        is_active: false,
      });
      return updated.data;
    }

    return response.data;
  },

  /**
   * Update an existing server
   * PUT /api/servers/:id
   * Body: { name, ip_address, description, is_active }
   */
  async update(id, serverData) {
    const payload = {
      name: serverData.name?.trim(),
      ip_address: serverData.ip_address?.trim(),
      description: serverData.description?.trim(),
      prometheus_instance: serverData.prometheus_instance?.trim(),
      is_active: typeof serverData.is_active === 'boolean'
        ? serverData.is_active
        : undefined,
    };

    const response = await apiClient.put(`/servers/${id}`, payload);
    return response.data;
  },

  /**
   * Toggle server active state
   * PUT /api/servers/:id
   */
  async toggleActive(id, currentStatus) {
    const response = await apiClient.put(`/servers/${id}`, {
      is_active: !currentStatus,
    });
    return response.data;
  },

  /**
   * Delete server by ID
   * DELETE /api/servers/:id
   */
  async remove(id) {
    const response = await apiClient.delete(`/servers/${id}`);
    return response.data;
  },
};

export default serverService;

