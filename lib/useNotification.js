// lib/useNotification.js
import { useState, useCallback } from "react";

export function useNotification() {
  const [notification, setNotification] = useState(null);

  const showNotification = useCallback((message, type = "info", duration = 5000) => {
    setNotification({ message, type, duration });
  }, []);

  const showSuccess = useCallback((message, duration = 5000) => {
    showNotification(message, "success", duration);
  }, [showNotification]);

  const showError = useCallback((message, duration = 5000) => {
    showNotification(message, "error", duration);
  }, [showNotification]);
  
  const showErrorLong = useCallback((message, duration = 7000) => {
    showNotification(message, "error", duration);
  }, [showNotification]);

  const showWarning = useCallback((message, duration = 5000) => {
    showNotification(message, "warning", duration);
  }, [showNotification]);

  const showInfo = useCallback((message, duration = 5000) => {
    showNotification(message, "info", duration);
  }, [showNotification]);

  const hideNotification = useCallback(() => {
    setNotification(null);
  }, []);

  return {
    notification,
    showNotification,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    hideNotification,
  };
}

