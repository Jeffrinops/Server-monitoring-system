// components/common/StatusBadge.jsx
import React from 'react';
import { CheckCircle2, XCircle, HelpCircle, Activity, PauseCircle } from 'lucide-react';

/**
 * StatusBadge renders clean, enterprise-style status indicators.
 * Type: 'app-status' (UP/DOWN/UNKNOWN) | 'active-status' (Active/Inactive) | 'monitoring-status' (Monitored/Paused)
 */
export default function StatusBadge({ type = 'app-status', status, size = 'sm' }) {
  const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  if (type === 'app-status') {
    const normalized = (status || 'UNKNOWN').toUpperCase();

    switch (normalized) {
      case 'UP':
        return (
          <span className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            UP
          </span>
        );
      case 'DOWN':
        return (
          <span className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-rose-50 text-rose-700 border border-rose-200 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            DOWN
          </span>
        );
      case 'UNKNOWN':
      default:
        return (
          <span className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-slate-100 text-slate-600 border border-slate-200 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            UNKNOWN
          </span>
        );
    }
  }

  if (type === 'active-status') {
    const isActive = Boolean(status);
    return isActive ? (
      <span className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 ${sizeClasses}`}>
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
        Active
      </span>
    ) : (
      <span className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-slate-100 text-slate-600 border border-slate-200 ${sizeClasses}`}>
        <PauseCircle className="w-3.5 h-3.5 text-slate-400" />
        Inactive
      </span>
    );
  }

  if (type === 'monitoring-status') {
    const isMonitored = Boolean(status);
    return isMonitored ? (
      <span className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-blue-50 text-blue-700 border border-blue-200 ${sizeClasses}`}>
        <Activity className="w-3.5 h-3.5 text-blue-600" />
        Monitored
      </span>
    ) : (
      <span className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-amber-50 text-amber-700 border border-amber-200 ${sizeClasses}`}>
        <PauseCircle className="w-3.5 h-3.5 text-amber-500" />
        Disabled
      </span>
    );
  }

  return null;
}

