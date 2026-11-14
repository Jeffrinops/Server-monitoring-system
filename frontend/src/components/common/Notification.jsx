// components/common/Notification.jsx
import React from 'react';
import { CheckCircle2, AlertCircle, Info, XCircle, X } from 'lucide-react';

export default function Notification({ notification, onDismiss }) {
  if (!notification) return null;

  const { type = 'info', message, details } = notification;

  const config = {
    success: {
      bg: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />,
      closeBtn: 'text-emerald-700 hover:bg-emerald-100',
    },
    error: {
      bg: 'bg-rose-50 border-rose-200 text-rose-900',
      icon: <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />,
      closeBtn: 'text-rose-700 hover:bg-rose-100',
    },
    warning: {
      bg: 'bg-amber-50 border-amber-200 text-amber-900',
      icon: <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />,
      closeBtn: 'text-amber-700 hover:bg-amber-100',
    },
    info: {
      bg: 'bg-blue-50 border-blue-200 text-blue-900',
      icon: <Info className="w-5 h-5 text-blue-600 flex-shrink-0" />,
      closeBtn: 'text-blue-700 hover:bg-blue-100',
    },
  }[type] || {
    bg: 'bg-slate-50 border-slate-200 text-slate-900',
    icon: <Info className="w-5 h-5 text-slate-600 flex-shrink-0" />,
    closeBtn: 'text-slate-700 hover:bg-slate-100',
  };

  return (
    <div className={`p-4 rounded-xl border shadow-sm flex items-start gap-3 transition-all ${config.bg}`}>
      <div className="mt-0.5">{config.icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium leading-snug">{message}</p>
        {details && (
          <p className="mt-1 text-xs opacity-90 break-words font-mono bg-white/50 p-1.5 rounded border border-current/10">
            {details}
          </p>
        )}
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className={`p-1 rounded-lg transition-colors -mr-1 -mt-1 ${config.closeBtn}`}
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

