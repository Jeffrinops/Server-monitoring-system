// components/layout/Header.jsx
import React from 'react';
import { useLocation } from 'react-router-dom';
import { RefreshCw, Menu, ChevronRight, Home, Server, Layers, LineChart, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function Header({ onRefresh, isRefreshing, onMenuClick, backendHealthy }) {
  const { logout } = useAuth();
  const location = useLocation();

  const getPageInfo = () => {
    switch (location.pathname) {
      case '/':
        return {
          title: 'System Overview',
          subtitle: 'Real-time telemetry and infrastructure health metrics',
          breadcrumb: 'Overview',
          icon: Home,
        };
      case '/servers':
        return {
          title: 'Server Management',
          subtitle: 'Register, configure, and monitor host instances',
          breadcrumb: 'Server Management',
          icon: Server,
        };
      case '/applications':
        return {
          title: 'Application Management',
          subtitle: 'Maintain application probe endpoints and uptime targets',
          breadcrumb: 'Application Management',
          icon: Layers,
        };
      case '/grafana':
        return {
          title: 'Grafana Dashboard',
          subtitle: 'Deep-dive Prometheus metrics visualization & historical telemetry',
          breadcrumb: 'Grafana Dashboard',
          icon: LineChart,
        };
      default:
        return {
          title: 'SMS Dashboard',
          subtitle: 'Server Monitoring System',
          breadcrumb: 'Dashboard',
          icon: Home,
        };
    }
  };

  const info = getPageInfo();
  const PageIcon = info.icon;

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200/80 shadow-xs">
      <div className="px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
        {/* Left side: Hamburger (mobile) + Title & Breadcrumb */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <nav className="flex items-center gap-1.5 text-xs text-slate-600 mb-0.5">
              <span className="flex items-center gap-1 hover:text-slate-700">
                <span>SMS</span>
              </span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="font-medium text-slate-700">{info.breadcrumb}</span>
            </nav>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <PageIcon className="w-5 h-5 text-blue-600 hidden sm:inline-block" />
              {info.title}
            </h1>
          </div>
        </div>

        {/* Right side: Backend connection indicator + Refresh button */}
        <div className="flex items-center gap-3">
          {/* Backend Status indicator */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                backendHealthy === true
                  ? 'bg-emerald-500 ring-2 ring-emerald-200 animate-pulse'
                  : backendHealthy === false
                  ? 'bg-rose-500 ring-2 ring-rose-200'
                  : 'bg-amber-400 ring-2 ring-amber-200'
              }`}
            />
            <span className="font-medium text-slate-600">
              {backendHealthy === true
                ? 'Backend Connected'
                : backendHealthy === false
                ? 'Backend Offline'
                : 'Connecting...'}
            </span>
          </div>

          {/* Refresh button */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 active:bg-slate-100 shadow-2xs transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            title="Refresh current data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : 'text-slate-500'}`} />
            <span className="hidden sm:inline">{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          {/* Logout button */}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50 active:bg-red-100 shadow-2xs transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

