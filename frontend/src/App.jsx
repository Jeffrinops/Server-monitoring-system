// App.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import Overview from './pages/Overview';
import ServerManagement from './pages/ServerManagement';
import ApplicationManagement from './pages/ApplicationManagement';
import GrafanaDashboard from './pages/GrafanaDashboard';
import Login from './pages/Login';
import Notification from './components/common/Notification';
import { NotificationProvider, useNotification } from './hooks/useNotification';
import { monitoringService } from './services/monitoringService';

function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [backendHealthy, setBackendHealthy] = useState(null);

  const { notification, clearNotification } = useNotification();

  const checkHealth = useCallback(async () => {
    try {
      const res = await monitoringService.getHealth();
      setBackendHealthy(Boolean(res?.success));
    } catch (err) {
      setBackendHealthy(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setRefreshSignal((prev) => prev + 1);
    await checkHealth();
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex">
      {/* Dark Navy Sidebar */}
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Header */}
        <Header
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
          onMenuClick={() => setMobileOpen(true)}
          backendHealthy={backendHealthy}
        />

        {/* Floating Notification Toast */}
        <div className="fixed top-4 right-4 z-50 max-w-md w-full px-4 pointer-events-none">
          {notification && (
            <div className="pointer-events-auto">
              <Notification
                notification={notification}
                onDismiss={clearNotification}
              />
            </div>
          )}
        </div>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <Routes>
            <Route path="/" element={<Overview refreshSignal={refreshSignal} />} />
            <Route path="/servers" element={<ServerManagement refreshSignal={refreshSignal} />} />
            <Route path="/applications" element={<ApplicationManagement refreshSignal={refreshSignal} />} />
            <Route path="/grafana" element={<GrafanaDashboard />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}
