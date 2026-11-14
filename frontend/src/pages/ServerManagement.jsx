// pages/ServerManagement.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Server,
  Plus,
  Search,
  Eye,
  Edit2,
  Trash2,
  Power,
  PowerOff,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  Cpu
} from 'lucide-react';
import { serverService } from '../services/serverService';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Loading, { SkeletonRow } from '../components/common/Loading';
import { useNotification } from '../hooks/useNotification';
import { formatDate } from '../utils/formatters';

export default function ServerManagement({ refreshSignal }) {
  const { notifySuccess, notifyError } = useNotification();

  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Target server being operated on
  const [selectedServer, setSelectedServer] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    ip_address: '',
    description: '',
    prometheus_instance: '',
    is_active: true,
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const fetchServers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await serverService.getAll();
      setServers(res.data || []);
    } catch (err) {
      console.error('Failed to load servers:', err);
      setError(err.message || 'Failed to fetch servers from backend');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServers();
  }, [fetchServers, refreshSignal]);

  // Validation
  const validateForm = () => {
    const errors = {};
    if (!formData.name || !formData.name.trim()) {
      errors.name = 'Server name is required';
    }
    if (!formData.ip_address || !formData.ip_address.trim()) {
      errors.ip_address = 'IP address is required';
    } else if (!/^[\d.:a-fA-F]+$/.test(formData.ip_address.trim())) {
      errors.ip_address = 'Invalid IP format (allowed: digits, dots, colons, hex)';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    setFormData({
      name: '',
      ip_address: '',
      description: '',
      prometheus_instance: '',
      is_active: true,
    });
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (server) => {
    setSelectedServer(server);
    setFormData({
      name: server.name || '',
      ip_address: server.ip_address || '',
      description: server.description || '',
      prometheus_instance: server.prometheus_instance || `${server.ip_address}:9100`,
      is_active: server.is_active ?? true,
    });
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  // Open View Modal
  const handleOpenView = (server) => {
    setSelectedServer(server);
    setIsViewModalOpen(true);
  };

  // Open Delete Dialog
  const handleOpenDelete = (server) => {
    setSelectedServer(server);
    setIsDeleteModalOpen(true);
  };

  // Submit Add
  const handleSubmitAdd = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await serverService.create(formData);
      notifySuccess(`Server "${formData.name}" added successfully`);
      setIsAddModalOpen(false);
      fetchServers();
    } catch (err) {
      notifyError(`Failed to create server: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Edit
  const handleSubmitEdit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await serverService.update(selectedServer.id, formData);
      notifySuccess(`Server "${formData.name}" updated successfully`);
      setIsEditModalOpen(false);
      fetchServers();
    } catch (err) {
      notifyError(`Failed to update server: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Toggle Active Status
  const handleToggleActive = async (server) => {
    setTogglingId(server.id);
    const newStatus = !server.is_active;
    try {
      await serverService.toggleActive(server.id, server.is_active);
      notifySuccess(`Server "${server.name}" marked as ${newStatus ? 'Active' : 'Inactive'}`);
      fetchServers();
    } catch (err) {
      notifyError(`Failed to update server status: ${err.message}`);
    } finally {
      setTogglingId(null);
    }
  };

  // Submit Delete
  const handleConfirmDelete = async () => {
    if (!selectedServer) return;
    setDeleting(true);
    try {
      await serverService.remove(selectedServer.id);
      notifySuccess(`Server "${selectedServer.name}" deleted successfully`);
      setIsDeleteModalOpen(false);
      setSelectedServer(null);
      fetchServers();
    } catch (err) {
      notifyError(`Failed to delete server: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  // Filtering
  const filteredServers = servers.filter((server) => {
    const matchesSearch =
      server.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      server.ip_address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (server.description && server.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && server.is_active) ||
      (statusFilter === 'INACTIVE' && !server.is_active);

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Top action bar: Search, Filter, and Add Server Button */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Search & Filter */}
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by server name, IP address, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Status ({servers.length})</option>
              <option value="ACTIVE">Active ({servers.filter((s) => s.is_active).length})</option>
              <option value="INACTIVE">Inactive ({servers.filter((s) => !s.is_active).length})</option>
            </select>
          </div>
        </div>

        {/* Add Server Button */}
        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:bg-blue-800 shadow-sm shadow-blue-500/20 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <Plus className="w-4 h-4" />
          <span>Add Server</span>
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <span className="font-semibold block text-sm">Failed to retrieve servers</span>
            {error}
          </div>
          <button
            onClick={fetchServers}
            className="px-3 py-1 text-xs font-semibold rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Server Management Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200/80 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-6">Server Name</th>
                <th className="py-3.5 px-6">IP Address</th>
                <th className="py-3.5 px-6">Description</th>
                <th className="py-3.5 px-6">Monitoring Endpoint</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} cols={6} />)
              ) : filteredServers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Server className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="font-medium text-slate-600 text-sm">No servers found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchQuery
                        ? 'Try adjusting your search query or status filter.'
                        : 'Click "Add Server" above to register your first monitored host.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredServers.map((server) => {
                  const nodeExporterEndpoint = server.prometheus_instance || `${server.ip_address}:9100`;
                  const isToggling = togglingId === server.id;

                  return (
                    <tr key={server.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Server Name */}
                      <td className="py-4 px-6 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${server.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                          <span className="truncate max-w-[160px] sm:max-w-[200px]" title={server.name}>
                            {server.name}
                          </span>
                        </div>
                      </td>

                      {/* IP Address */}
                      <td className="py-4 px-6 font-mono text-slate-700 text-xs">
                        {server.ip_address}
                      </td>

                      {/* Description */}
                      <td className="py-4 px-6 text-slate-500 max-w-[200px] truncate" title={server.description || 'No description'}>
                        {server.description || <span className="text-slate-300 italic">No description</span>}
                      </td>

                      {/* Monitoring Endpoint */}
                      <td className="py-4 px-6 font-mono text-slate-500 text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700">
                          {nodeExporterEndpoint}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        <StatusBadge type="active-status" status={server.is_active} />
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center gap-1">
                          {/* View */}
                          <button
                            type="button"
                            onClick={() => handleOpenView(server)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            title="View Server Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(server)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                            title="Edit Server"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Enable/Disable Toggle */}
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => handleToggleActive(server)}
                            className={`p-1.5 rounded-lg transition-colors ${server.is_active
                              ? 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                              : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                              }`}
                            title={server.is_active ? 'Disable Server' : 'Enable Server'}
                          >
                            {isToggling ? (
                              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                            ) : server.is_active ? (
                              <PowerOff className="w-4 h-4" />
                            ) : (
                              <Power className="w-4 h-4" />
                            )}
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleOpenDelete(server)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete Server"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: ADD SERVER */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => !submitting && setIsAddModalOpen(false)}
        title="Register New Server"
        subtitle="Add a host server to the SMS database and target monitoring discovery."
      >
        <form onSubmit={handleSubmitAdd} className="space-y-4">
          {/* Server Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Server Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Production Web Host 01"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-3.5 py-2 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${formErrors.name ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300'
                }`}
            />
            {formErrors.name && (
              <p className="mt-1 text-xs text-rose-500">{formErrors.name}</p>
            )}
          </div>

          {/* IP Address */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              IP Address <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. 192.168.1.100 or 10.0.0.1"
              value={formData.ip_address}
              onChange={(e) => setFormData({ ...formData, ip_address: e.target.value })}
              className={`w-full px-3.5 py-2 text-xs rounded-lg border font-mono bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${formErrors.ip_address ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300'
                }`}
            />
            {formErrors.ip_address && (
              <p className="mt-1 text-xs text-rose-500">{formErrors.ip_address}</p>
            )}
          </div>

          {/* Prometheus Instance / Node Exporter Endpoint */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Prometheus Instance / Node Exporter Endpoint
            </label>
            <input
              type="text"
              placeholder={formData.ip_address ? `${formData.ip_address}:9100` : '192.168.1.100:9100'}
              value={formData.prometheus_instance}
              onChange={(e) => setFormData({ ...formData, prometheus_instance: e.target.value })}
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 font-mono bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Prometheus queries scrape Node Exporter metrics from this target (default port 9100).
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Primary application server hosting customer frontend and API gateway..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Active Status Toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Active Status</span>
              <span className="text-[11px] text-slate-500">Enable this server for active health checks</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:bg-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm transition-colors"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? 'Registering...' : 'Register Server'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: EDIT SERVER */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => !submitting && setIsEditModalOpen(false)}
        title={`Edit Server: ${selectedServer?.name || ''}`}
        subtitle="Update host registration metadata in PostgreSQL"
      >
        <form onSubmit={handleSubmitEdit} className="space-y-4">
          {/* Server Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Server Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-3.5 py-2 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${formErrors.name ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300'
                }`}
            />
            {formErrors.name && (
              <p className="mt-1 text-xs text-rose-500">{formErrors.name}</p>
            )}
          </div>

          {/* IP Address */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              IP Address <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formData.ip_address}
              onChange={(e) => setFormData({ ...formData, ip_address: e.target.value })}
              className={`w-full px-3.5 py-2 text-xs rounded-lg border font-mono bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${formErrors.ip_address ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300'
                }`}
            />
            {formErrors.ip_address && (
              <p className="mt-1 text-xs text-rose-500">{formErrors.ip_address}</p>
            )}
          </div>

          {/* Prometheus Instance / Node Exporter Endpoint */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Prometheus Instance / Node Exporter Endpoint
            </label>
            <input
              type="text"
              value={formData.prometheus_instance}
              onChange={(e) => setFormData({ ...formData, prometheus_instance: e.target.value })}
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 font-mono bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Active Status Toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Active Status</span>
              <span className="text-[11px] text-slate-500">Enable or disable monitoring evaluation</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 focus:outline-none transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:bg-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm transition-colors"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: VIEW SERVER DETAILS */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        title="Server Details"
        subtitle={`Server #${selectedServer?.id} telemetry profile`}
      >
        {selectedServer && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Server Name
                </span>
                <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                  {selectedServer.name}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Status
                </span>
                <div className="mt-1">
                  <StatusBadge type="active-status" status={selectedServer.is_active} />
                </div>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  IP Address
                </span>
                <span className="font-mono text-slate-700 mt-0.5 block">
                  {selectedServer.ip_address}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Node Exporter Endpoint
                </span>
                <span className="font-mono text-slate-700 mt-0.5 block">
                  {selectedServer.ip_address}:9100
                </span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Description
              </span>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
                {selectedServer.description || 'No description provided.'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-[11px] text-slate-400 border-t border-slate-100 pt-3">
              <div>
                <span>Created: </span>
                <span className="text-slate-600 font-medium">{formatDate(selectedServer.created_at)}</span>
              </div>
              <div>
                <span>Updated: </span>
                <span className="text-slate-600 font-medium">{formatDate(selectedServer.updated_at)}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        title={`Delete Server: ${selectedServer?.name}?`}
        message={`Are you sure you want to delete server "${selectedServer?.name}" (${selectedServer?.ip_address})? Any applications associated with this server will have their server assignment detached.`}
        confirmText="Delete Server"
        variant="danger"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setIsDeleteModalOpen(false)}
      />
    </div>
  );
}

