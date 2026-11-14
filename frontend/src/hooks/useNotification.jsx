// hooks/useNotification.jsx
import React, { createContext, useContext, useState, useCallback } from 'react';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [notification, setNotification] = useState(null);

  const notify = useCallback(({ type = 'info', message, details = null, duration = 5000 }) => {
    const id = Date.now();
    setNotification({ id, type, message, details });

    if (duration > 0) {
      setTimeout(() => {
        setNotification((current) => (current && current.id === id ? null : current));
      }, duration);
    }
  }, []);

  const notifySuccess = useCallback((message, details) => {
    notify({ type: 'success', message, details });
  }, [notify]);

  const notifyError = useCallback((message, details) => {
    notify({ type: 'error', message, details, duration: 8000 });
  }, [notify]);

  const notifyWarning = useCallback((message, details) => {
    notify({ type: 'warning', message, details });
  }, [notify]);

  const notifyInfo = useCallback((message, details) => {
    notify({ type: 'info', message, details });
  }, [notify]);

  const clearNotification = useCallback(() => {
    setNotification(null);
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notification,
        notify,
        notifySuccess,
        notifyError,
        notifyWarning,
        notifyInfo,
        clearNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}

