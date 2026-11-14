// pages/Overview.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { 
  Server, 
  Layers, 
  CheckCircle2, 
  Activity, 
  AlertCircle, 
  ArrowUpRight, 
  Clock, 
  ExternalLink,
  ShieldCheck,
  ServerOff,
  RefreshCw
} from 'lucide-react';
import { serverService } from '../services/serverService';
import { applicationService } from '../services/applicationService';
import StatusBadge from '../components/common/StatusBadge';
import Loading, { SkeletonRow } from '../components/common/Loading';
import { formatDate, formatRelativeTime } from '../utils/formatters';

export default function Overview({ refreshSignal }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [servers, setServers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchOverviewData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [serversRes, appsRes] = await Promise.all([
        serverService.getAll(),
        applicationService.getAll(),
      ]);

      const serverList = serversRes?.data || [];
      const appList = appsRes?.data || [];

      setServers(serverList);
      setApplications(appList);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to load overview data:', err);
      setError(err.message || 'Unable to connect to SMS Backend API. Please verify the backend is running at http://localhost:3001');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverviewData();
  }, [fetchOverviewData, refreshSignal]);

  // Derived metrics
  const totalServers = servers.length;
  const activeServers = servers.filter((s) => s.is_active).length;
  const totalApps = applications.length;
  const monitoredApps = applications.filter((a) => a.is_monitored).length;
  const appsUp = applications.filter((a) => a.current_status === 'UP').length;
  const appsDown = applications.filter((a) => a.current_status === 'DOWN').length;

  // Recent 5 servers and recent 5 applications
  const recentServers = servers.slice(0, 5);
  const recentApps = applications.slice(0, 5);

  // Map server ID to app count
  const appCountByServer = applications.reduce((acc, app) => {
    if (app.server_id) {
      acc[app.server_id] = (acc[app.server_id] || 0) + 1;
    }
    return acc;
  }, {});

  if (loading && servers.length === 0 && applications.length === 0) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-white border border-slate-200/80 p-5 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-1/2 mb-3"></div>
              <div className="h-8 bg-slate-200 rounded w-1/3"></div>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-slate-200/80 p-6">
          <Loading message="Loading system metrics from SMS Backend..." />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-semibold">Backend Connection Issue</h4>
            <p className="text-xs text-rose-700 mt-0.5">{error}</p>
          </div>
          <button
            onClick={fetchOverviewData}
            className="px-3 py-1 text-xs font-semibold rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Top Banner / System Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">System Infrastructure Overview</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Synchronized with PostgreSQL metadata & Prometheus telemetry
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          {lastUpdated && (
            <span className="flex items-center gap-1.5 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Updated {formatRelativeTime(lastUpdated)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 font-medium text-slate-700 border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Node / Express Backend
          </span>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Servers */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Servers
            </span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
              <Server className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{totalServers}</span>
            <span className="text-xs text-slate-500">registered hosts</span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center gap-1">
            <span>Database registry</span>
          </div>
        </div>

        {/* Active Servers */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Servers
            </span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{activeServers}</span>
            <span className="text-xs text-emerald-600 font-medium">
              {totalServers > 0 ? `${Math.round((activeServers / totalServers) * 100)}% active` : '0%'}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {totalServers - activeServers} inactive hosts
          </div>
        </div>

        {/* Total Applications */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Applications
            </span>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{totalApps}</span>
            <span className="text-xs text-slate-500">probe targets</span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center gap-2">
            <span className="text-emerald-600 font-medium">{appsUp} UP</span>
            <span>•</span>
            <span className="text-rose-600 font-medium">{appsDown} DOWN</span>
          </div>
        </div>

        {/* Monitored Applications */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Monitored Applications
            </span>
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{monitoredApps}</span>
            <span className="text-xs text-purple-600 font-medium">
              {totalApps > 0 ? `${Math.round((monitoredApps / totalApps) * 100)}% enabled` : '0%'}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {totalApps - monitoredApps} monitoring paused
          </div>
        </div>
      </div>

      {/* Two Column Grid: Recent Servers and Recent Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Servers Card */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <Server className="w-4 h-4 text-blue-600" />
              <h3 className="font-semibold text-slate-900 text-sm">Recent Servers</h3>
            </div>
            <Link
              to="/servers"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              View all ({totalServers})
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto flex-1">
            {recentServers.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No servers registered yet. Go to Server Management to add one.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-5">Server Name</th>
                    <th className="py-3 px-5">IP Address</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Apps</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentServers.map((server) => (
                    <tr key={server.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                          <span className="truncate max-w-[140px] sm:max-w-[180px]">{server.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-slate-600 text-[11px]">
                        {server.ip_address}
                      </td>
                      <td className="py-3.5 px-5">
                        <StatusBadge type="active-status" status={server.is_active} />
                      </td>
                      <td className="py-3.5 px-5 text-right font-medium text-slate-700">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                          {appCountByServer[server.id] || 0}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Recent Applications Card */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-indigo-600" />
              <h3 className="font-semibold text-slate-900 text-sm">Recent Applications</h3>
            </div>
            <Link
              to="/applications"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              View all ({totalApps})
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto flex-1">
            {recentApps.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No applications registered yet. Go to Application Management to add one.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-5">Application Name</th>
                    <th className="py-3 px-5">Assigned Server</th>
                    <th className="py-3 px-5">URL</th>
                    <th className="py-3 px-5 text-right">Current Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentApps.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-slate-900">
                        <span className="truncate max-w-[130px] block" title={app.name}>
                          {app.name}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-slate-600">
                        {app.server_name ? (
                          <span className="font-medium text-slate-800">{app.server_name}</span>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[11px] text-slate-500">
                        <span className="truncate max-w-[120px] block" title={app.url}>
                          {app.url}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <StatusBadge type="app-status" status={app.current_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

