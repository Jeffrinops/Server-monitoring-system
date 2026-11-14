// components/common/Loading.jsx
import React from 'react';
import { Loader2 } from 'lucide-react';

export default function Loading({ message = 'Loading data...', fullScreen = false, size = 'md' }) {
  const spinnerSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-10 h-10' : 'w-7 h-7';

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/40 backdrop-blur-sm">
        <div className="bg-white p-6 rounded-xl shadow-xl flex flex-col items-center max-w-sm text-center">
          <Loader2 className={`${spinnerSize} text-blue-600 animate-spin mb-3`} />
          <p className="text-sm font-medium text-slate-700">{message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <Loader2 className={`${spinnerSize} text-blue-600 animate-spin mb-2.5`} />
      <p className="text-sm text-slate-500 font-medium">{message}</p>
    </div>
  );
}

export function SkeletonRow({ cols = 5 }) {
  return (
    <tr className="animate-pulse border-b border-slate-100">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="py-4 px-6">
          <div className="h-4 bg-slate-200 rounded w-3/4"></div>
        </td>
      ))}
    </tr>
  );
}

