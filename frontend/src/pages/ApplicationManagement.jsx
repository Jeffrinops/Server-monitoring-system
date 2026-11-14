// pages/ApplicationManagement.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { 
  Layers, 
  Plus, 
  Search, 
  Eye, 
  Edit2, 
  Trash2, 
  Power, 
  PowerOff, 
  AlertCircle, 
  ExternalLink,
  Loader2,
  Server,
  Activity,
  Globe
} from 'lucide-react';
import { applicationService } from '../services/applicationService';
import { serverService } from '../services/serverService';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Loading, { SkeletonRow } from '../components/common/Loading';
import { useNotification } from '../hooks/useNotification';
import { formatDate } from '../utils/formatters';

export default function ApplicationManagement({ refreshSignal }) {
  const { notifySuccess, notifyError } = useNotification();

  const [applications, setApplications] = useState([]);
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'UP' | 'DOWN' | 'UNKNOWN'
  const [monitoringFilter, setMonitoringFilter] = useState('ALL'); // 'ALL' | 'MONITORED' | 'PAUSED'

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Target application
  const [selectedApp, setSelectedApp] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    description: '',
    server_id: '',
    is_monitored: true,
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [appsRes, serversRes] = await Promise.all([
        applicationService.getAll(),
        serverService.getAll(),
      ]);
      setApplications(appsRes.data || []);
      setServers(serversRes.data || []);
    } catch (err) {
      console.error('Failed to load application data:', err);
      setError(err.message || 'Failed to fetch applications from backend');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData, refreshSignal]);

  // Validation
  const validateForm = () => {
    const errors = {};
    if (!formData.name || !formData.name.trim()) {
      errors.name = 'Application name is required';
    }
    if (!formData.url || !formData.url.trim()) {
      errors.url = 'Application URL is required';
    } else {
      try {
        const parsed = new URL(formData.url.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          errors.url = 'URL must start with http:// or https://';
        }
      } catch (e) {
        errors.url = 'Please enter a valid URL (e.g. https://example.com)';
      }
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    setFormData({
      name: '',
      url: '',
      description: '',
      server_id: servers.length > 0 ? String(servers[0].id) : '',
      is_monitored: true,
    });
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (app) => {
    setSelectedApp(app);
    setFormData({
      name: app.name || '',
      url: app.url || '',
      description: app.description || '',
      server_id: app.server_id ? String(app.server_id) : '',
      is_monitored: app.is_monitored ?? true,
    });
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  // Open View Modal
  const handleOpenView = (app) => {
    setSelectedApp(app);
    setIsViewModalOpen(true);
  };

  // Open Delete Dialog
  const handleOpenDelete = (app) => {
    setSelectedApp(app);
    setIsDeleteModalOpen(true);
  };

  // Submit Add
  const handleSubmitAdd = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await applicationService.create(formData);
      notifySuccess(`Application "${formData.name}" added successfully`);
      setIsAddModalOpen(false);
      fetchData();
    } catch (err) {
      notifyError(`Failed to create application: ${err.message}`);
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
      await applicationService.update(selectedApp.id, formData);
      notifySuccess(`Application "${formData.name}" updated successfully`);
      setIsEditModalOpen(false);
      fetchData();
    } catch (err) {
      notifyError(`Failed to update application: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Toggle Monitored Status
  const handleToggleMonitored = async (app) => {
    setTogglingId(app.id);
    const newStatus = !app.is_monitored;
    try {
      await applicationService.toggleMonitored(app.id, app.is_monitored);
      notifySuccess(
        `Monitoring ${newStatus ? 'enabled' : 'disabled'} for "${app.name}"`
      );
      fetchData();
    } catch (err) {
      notifyError(`Failed to update monitoring status: ${err.message}`);
    } finally {
      setTogglingId(null);
    }
  };

  // Submit Delete
  const handleConfirmDelete = async () => {
    if (!selectedApp) return;
    setDeleting(true);
    try {
      await applicationService.remove(selectedApp.id);
      notifySuccess(`Application "${selectedApp.name}" deleted successfully`);
      setIsDeleteModalOpen(false);
      setSelectedApp(null);
      fetchData();
    } catch (err) {
      notifyError(`Failed to delete application: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  // Filtering
  const filteredApps = applications.filter((app) => {
    const matchesSearch =
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.description && app.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (app.server_name && app.server_name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'UP' && app.current_status === 'UP') ||
      (statusFilter === 'DOWN' && app.current_status === 'DOWN') ||
      (statusFilter === 'UNKNOWN' && (app.current_status === 'UNKNOWN' || !app.current_status));

    const matchesMonitoring =
      monitoringFilter === 'ALL' ||
      (monitoringFilter === 'MONITORED' && app.is_monitored) ||
      (monitoringFilter === 'PAUSED' && !app.is_monitored);

    return matchesSearch && matchesStatus && matchesMonitoring;
  });

  return (
    <div className="space-y-6">
      {/* Top action bar: Search, Filter, and Add Application Button */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Search & Filter */}
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by app name, URL, server..."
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
              <option value="ALL">Probe Status (All)</option>
              <option value="UP">UP Only</option>
              <option value="DOWN">DOWN Only</option>
              <option value="UNKNOWN">UNKNOWN Only</option>
            </select>

            <select
              value={monitoringFilter}
              onChange={(e) => setMonitoringFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Monitoring (All)</option>
              <option value="MONITORED">Monitored</option>
              <option value="PAUSED">Disabled</option>
            </select>
          </div>
        </div>

        {/* Add Application Button */}
        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:bg-blue-800 shadow-sm shadow-blue-500/20 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <Plus className="w-4 h-4" />
          <span>Add Application</span>
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <span className="font-semibold block text-sm">Failed to retrieve applications</span>
            {error}
          </div>
          <button
            onClick={fetchData}
            className="px-3 py-1 text-xs font-semibold rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Application Management Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200/80 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-6">Application Name</th>
                <th className="py-3.5 px-6">URL</th>
                <th className="py-3.5 px-6">Description</th>
                <th className="py-3.5 px-6">Assigned Server</th>
                <th className="py-3.5 px-6">Monitoring Status</th>
                <th className="py-3.5 px-6">Current Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} cols={7} />)
              ) : filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Layers className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="font-medium text-slate-600 text-sm">No applications found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchQuery
                        ? 'Try adjusting your search criteria.'
                        : 'Click "Add Application" above to register your first web application target.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => {
                  const isToggling = togglingId === app.id;

                  return (
                    <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Application Name */}
                      <td className="py-4 px-6 font-semibold text-slate-900">
                        <span className="truncate max-w-[150px] block" title={app.name}>
                          {app.name}
                        </span>
                      </td>

                      {/* URL */}
                      <td className="py-4 px-6 font-mono text-slate-600">
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 hover:underline max-w-[200px] truncate"
                          title={app.url}
                        >
                          <span className="truncate">{app.url}</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                        </a>
                      </td>

                      {/* Description */}
                      <td className="py-4 px-6 text-slate-500 max-w-[180px] truncate" title={app.description || 'No description'}>
                        {app.description || <span className="text-slate-300 italic">No description</span>}
                      </td>

                      {/* Assigned Server */}
                      <td className="py-4 px-6 text-slate-700">
                        {app.server_name ? (
                          <div className="flex items-center gap-1.5">
                            <Server className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span className="font-medium truncate max-w-[130px]">{app.server_name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>

                      {/* Monitoring Status */}
                      <td className="py-4 px-6">
                        <StatusBadge type="monitoring-status" status={app.is_monitored} />
                      </td>

                      {/* Current Status (UP / DOWN / UNKNOWN) */}
                      <td className="py-4 px-6">
                        <StatusBadge type="app-status" status={app.current_status} />
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center gap-1">
                          {/* View */}
                          <button
                            type="button"
                            onClick={() => handleOpenView(app)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            title="View Application Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(app)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                            title="Edit Application"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Enable/Disable Monitoring Toggle */}
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => handleToggleMonitored(app)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              app.is_monitored
                                ? 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                                : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={app.is_monitored ? 'Disable Monitoring' : 'Enable Monitoring'}
                          >
                            {isToggling ? (
                              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                            ) : app.is_monitored ? (
                              <PowerOff className="w-4 h-4" />
                            ) : (
                              <Power className="w-4 h-4" />
                            )}
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleOpenDelete(app)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete Application"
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

      {/* MODAL: ADD APPLICATION */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => !submitting && setIsAddModalOpen(false)}
        title="Register New Application"
        subtitle="Add a target URL to the SMS database and Blackbox Exporter probe discovery."
      >
        <form onSubmit={handleSubmitAdd} className="space-y-4">
          {/* Application Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Application Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Customer Portal or Corporate Website"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-3.5 py-2 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                formErrors.name ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300'
              }`}
            />
            {formErrors.name && (
              <p className="mt-1 text-xs text-rose-500">{formErrors.name}</p>
            )}
          </div>

          {/* Application URL */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Application URL <span className="text-rose-500">*</span>
            </label>
            <input
              type="url"
              placeholder="https://example.com/health"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              className={`w-full px-3.5 py-2 text-xs rounded-lg border font-mono bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                formErrors.url ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300'
              }`}
            />
            {formErrors.url && (
              <p className="mt-1 text-xs text-rose-500">{formErrors.url}</p>
            )}
            <p className="mt-1 text-[11px] text-slate-400">
              Must include http:// or https:// protocol. Probed periodically by Blackbox Exporter.
            </p>
          </div>

          {/* Assigned Server Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assigned Server
            </label>
            <select
              value={formData.server_id}
              onChange={(e) => setFormData({ ...formData, server_id: e.target.value })}
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">-- None / Unassigned --</option>
              {servers.map((server) => (
                <option key={server.id} value={server.id}>
                  {server.name} ({server.ip_address})
                </option>
              ))}
            </select>
            {servers.length === 0 && (
              <p className="mt-1 text-[11px] text-amber-600">
                No servers available in database. You can still create an unassigned application.
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Primary client application serving REST and GraphQL APIs..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Enable Monitoring Toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Enable Monitoring</span>
              <span className="text-[11px] text-slate-500">Include in periodic Blackbox probe checks and alert triggers</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_monitored}
                onChange={(e) => setFormData({ ...formData, is_monitored: e.target.checked })}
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
              <span>{submitting ? 'Registering...' : 'Register Application'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: EDIT APPLICATION */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => !submitting && setIsEditModalOpen(false)}
        title={`Edit Application: ${selectedApp?.name || ''}`}
        subtitle="Update application probe targets and server assignment"
      >
        <form onSubmit={handleSubmitEdit} className="space-y-4">
          {/* Application Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Application Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-3.5 py-2 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                formErrors.name ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300'
              }`}
            />
            {formErrors.name && (
              <p className="mt-1 text-xs text-rose-500">{formErrors.name}</p>
            )}
          </div>

          {/* Application URL */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Application URL <span className="text-rose-500">*</span>
            </label>
            <input
              type="url"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              className={`w-full px-3.5 py-2 text-xs rounded-lg border font-mono bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                formErrors.url ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300'
              }`}
            />
            {formErrors.url && (
              <p className="mt-1 text-xs text-rose-500">{formErrors.url}</p>
            )}
          </div>

          {/* Assigned Server */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assigned Server
            </label>
            <select
              value={formData.server_id}
              onChange={(e) => setFormData({ ...formData, server_id: e.target.value })}
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">-- None / Unassigned --</option>
              {servers.map((server) => (
                <option key={server.id} value={server.id}>
                  {server.name} ({server.ip_address})
                </option>
              ))}
            </select>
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

          {/* Enable Monitoring Toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Enable Monitoring</span>
              <span className="text-[11px] text-slate-500">Toggle active probe polling in the monitoring loop</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_monitored}
                onChange={(e) => setFormData({ ...formData, is_monitored: e.target.checked })}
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

      {/* MODAL: VIEW APPLICATION DETAILS */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        title="Application Details"
        subtitle={`Application #${selectedApp?.id} monitoring target`}
      >
        {selectedApp && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Application Name
                </span>
                <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                  {selectedApp.name}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Current Probe Status
                </span>
                <div className="mt-1">
                  <StatusBadge type="app-status" status={selectedApp.current_status} />
                </div>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Monitoring State
                </span>
                <div className="mt-1">
                  <StatusBadge type="monitoring-status" status={selectedApp.is_monitored} />
                </div>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Assigned Server
                </span>
                <span className="font-medium text-slate-800 mt-1 block">
                  {selectedApp.server_name ? (
                    `${selectedApp.server_name} (${selectedApp.server_ip})`
                  ) : (
                    <span className="text-slate-400 italic">None</span>
                  )}
                </span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Target URL
              </span>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between font-mono text-[11px] text-blue-700">
                <span className="truncate mr-2">{selectedApp.url}</span>
                <a
                  href={selectedApp.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1 flex-shrink-0 transition-colors font-sans text-xs"
                >
                  <span>Open</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Description
              </span>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
                {selectedApp.description || 'No description provided.'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-[11px] text-slate-400 border-t border-slate-100 pt-3">
              <div>
                <span>Created: </span>
                <span className="text-slate-600 font-medium">{formatDate(selectedApp.created_at)}</span>
              </div>
              <div>
                <span>Updated: </span>
                <span className="text-slate-600 font-medium">{formatDate(selectedApp.updated_at)}</span>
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
        title={`Delete Application: ${selectedApp?.name}?`}
        message={`Are you sure you want to delete application "${selectedApp?.name}" (${selectedApp?.url})? This will remove all associated telemetry target discovery records.`}
        confirmText="Delete Application"
        variant="danger"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setIsDeleteModalOpen(false)}
      />
    </div>
  );
}

