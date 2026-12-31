import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ADMIN_PERMISSIONS } from "../constants/permissions";
import { adminAlertsService } from "../services/adminAlertsService";
import { normalizeAlert } from "../utils/alertAdapters";
import { hasPermission } from "../utils/authorization";
import { useAdminAuth } from "./AuthContext";

const AlertNotificationsContext = createContext(null);
const POLL_INTERVAL_MS = 15000;
const MAX_STORED_VIEWED_IDS = 500;

function getAdminId(adminUser) {
  return adminUser?.adminProfile?.id || adminUser?.id || adminUser?._id || null;
}

function getStorageKey(adminId) {
  return `sentinelr_admin_viewed_alerts_${adminId}`;
}

function readStoredIds(adminId) {
  if (!adminId || typeof window === "undefined") return new Set();
  try {
    const value = JSON.parse(localStorage.getItem(getStorageKey(adminId)) || "[]");
    return new Set(Array.isArray(value) ? value.map(String).slice(-MAX_STORED_VIEWED_IDS) : []);
  } catch {
    return new Set();
  }
}

function isReadByApi(alert) {
  return alert?.isRead === true || alert?.read === true || Boolean(alert?.readAt || alert?.viewedAt);
}

function isClosedAlert(alert) {
  return ["resolved", "false_alarm"].includes(alert?.status);
}

function extractAlertCollection(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.alerts)) return response.alerts;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.alerts)) return response.data.alerts;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  return [];
}

export function AlertNotificationsProvider({ children }) {
  const { adminUser, isSessionVerified } = useAdminAuth();
  const adminId = getAdminId(adminUser);
  const canViewAlerts = Boolean(
    isSessionVerified && adminUser && hasPermission(adminUser, ADMIN_PERMISSIONS.ALERTS_VIEW),
  );
  const [alerts, setAlerts] = useState([]);
  const [viewedIds, setViewedIds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    setViewedIds(readStoredIds(adminId));
    if (!adminId) return undefined;

    const storageKey = getStorageKey(adminId);
    const handleStorage = (event) => {
      if (event.key === storageKey) setViewedIds(readStoredIds(adminId));
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [adminId]);

  const refreshAlerts = useCallback(async ({ background = false } = {}) => {
    if (!canViewAlerts) return;
    const requestId = ++requestIdRef.current;
    if (background) setIsRefreshing(true);
    else {
      setIsLoading(true);
      setError(null);
    }

    try {
      const response = await adminAlertsService.getAlerts();
      if (requestId !== requestIdRef.current) return;
      setAlerts(extractAlertCollection(response).map(normalizeAlert).filter(Boolean));
      setError(null);
    } catch (requestError) {
      if (requestId !== requestIdRef.current) return;
      if (!background) setError(requestError.message || "Failed to load alerts.");
    } finally {
      if (requestId === requestIdRef.current) {
        if (background) setIsRefreshing(false);
        else setIsLoading(false);
      }
    }
  }, [canViewAlerts]);

  useEffect(() => {
    if (!canViewAlerts) {
      requestIdRef.current += 1;
      setAlerts([]);
      setError(null);
      setIsLoading(false);
      setIsRefreshing(false);
      return undefined;
    }

    refreshAlerts();
    const intervalId = window.setInterval(() => {
      refreshAlerts({ background: true });
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [canViewAlerts, refreshAlerts]);

  const markAlertViewed = useCallback((alertId) => {
    if (!adminId || alertId == null) return;
    const normalizedId = String(alertId);
    setViewedIds((current) => {
      if (current.has(normalizedId)) return current;
      const nextValues = [...current, normalizedId].slice(-MAX_STORED_VIEWED_IDS);
      try {
        localStorage.setItem(getStorageKey(adminId), JSON.stringify(nextValues));
      } catch {
        // The in-memory read state still keeps navigation behavior consistent.
      }
      return new Set(nextValues);
    });
  }, [adminId]);

  const unreadCount = useMemo(() => alerts.reduce((count, alert) => {
    if (!alert.id || isClosedAlert(alert) || isReadByApi(alert) || viewedIds.has(String(alert.id))) return count;
    return count + 1;
  }, 0), [alerts, viewedIds]);

  const value = useMemo(() => ({
    alerts,
    unreadCount,
    isLoading,
    isRefreshing,
    error,
    refreshAlerts,
    markAlertViewed,
  }), [alerts, error, isLoading, isRefreshing, markAlertViewed, refreshAlerts, unreadCount]);

  return (
    <AlertNotificationsContext.Provider value={value}>
      {children}
    </AlertNotificationsContext.Provider>
  );
}

export function useAlertNotifications() {
  const context = useContext(AlertNotificationsContext);
  if (!context) throw new Error("useAlertNotifications must be used within AlertNotificationsProvider");
  return context;
}
