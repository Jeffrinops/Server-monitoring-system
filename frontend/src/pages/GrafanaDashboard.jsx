// pages/GrafanaDashboard.jsx
import React, { useState } from 'react';
import {
  LineChart,
  ExternalLink,
  Maximize2,
  ShieldAlert,
  Info,
  Settings,
  Layers,
  Server,
  Activity
} from 'lucide-react';

export default function GrafanaDashboard() {
  const grafanaUrl = import.meta.env.VITE_GRAFANA_URL || 'http://localhost:3002';
  const [embedMode, setEmbedMode] = useState(false);
  const [iframeError, setIframeError] = useState(false);

  const handleOpenExternal = () => {
    window.open(grafanaUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100 flex-shrink-0 shadow-2xs">
              <LineChart className="w-6 h-6 stroke-[2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Grafana Monitoring System
                </h2>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-orange-100 text-orange-800 border border-orange-200">
                  External Telemetry
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-xl leading-relaxed">
                Primary monitoring visualizations, PromQL queries, and historical time-series dashboards are hosted in Grafana. The SMS Admin Frontend manages database entities and targets.
              </p>
              <div className="mt-3 flex items-center gap-2 font-mono text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 w-fit">
                <span className="text-slate-400">Endpoint:</span>
                <span className="font-semibold text-slate-800">{grafanaUrl}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={handleOpenExternal}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:bg-blue-800 shadow-sm shadow-blue-500/20 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <span>Launch Grafana</span>
              <ExternalLink className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setEmbedMode(!embedMode);
                setIframeError(false);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors focus:outline-none"
            >
              <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
              <span>{embedMode ? 'Hide Embedded View' : 'Embed Preview'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Embedded Iframe Preview (optional toggle) */}
      {embedMode && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="px-6 py-3 border-b border-slate-200/80 bg-slate-50/70 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="font-semibold text-slate-700">Embedded Grafana Viewer</span>
              <span className="text-slate-400 font-mono">({grafanaUrl})</span>
            </div>
            <button
              onClick={handleOpenExternal}
              className="text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
            >
              <span>Open in new window</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>

          <div className="relative w-full h-[650px] bg-slate-900">
            <iframe
              src={grafanaUrl}
              title="Grafana Dashboard"
              className="w-full h-full border-0"
              onError={() => setIframeError(true)}
            />
          </div>

          <div className="p-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
            <span>
              Note: If the dashboard appears blank or blocked by browser security, ensure <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-800">allow_embedding = true</code> is enabled in your Grafana config.
            </span>
            <button
              onClick={handleOpenExternal}
              className="font-semibold text-blue-600 hover:underline"
            >
              Launch external &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Configuration & Architecture Guidance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
            <Settings className="w-4 h-4 text-blue-600" />
            <h4>Configuration & Target Discovery</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            The SMS backend continuously coordinates with Prometheus. When a server or application is registered or toggled via this Admin Frontend:
          </p>
          <ol className="text-xs text-slate-600 space-y-2 list-decimal list-inside pl-1">
            <li>React client submits payload to SMS Backend API (`:3001`).</li>
            <li>Backend validates and persists record to PostgreSQL.</li>
            <li>Prometheus scrapes host Node Exporter (`:9100`) and Blackbox Exporter targets.</li>
            <li>Grafana renders realtime time-series metrics from Prometheus without duplicate storage.</li>
          </ol>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
            <Activity className="w-4 h-4 text-emerald-600" />
            <h4>Configured Grafana URL</h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            The Grafana URL is dynamically loaded from your frontend environment variables:
          </p>
          <div className="bg-slate-900 text-slate-200 p-3 rounded-lg font-mono text-xs">
            VITE_GRAFANA_URL={grafanaUrl}
          </div>
          <p className="text-[11px] text-slate-400">
            To change the URL, edit <code className="text-slate-600">frontend/.env</code> and restart the Vite development server.
          </p>
        </div>
      </div>
    </div>
  );
}

