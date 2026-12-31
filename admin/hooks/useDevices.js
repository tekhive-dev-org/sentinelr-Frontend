import { useCallback, useEffect, useState } from "react";
import { adminDevicesService } from "../services/adminDevicesService";
import { normalizeDevice } from "../utils/deviceAdapters";

const REFRESH_INTERVAL_MS = 30000;

export default function useDevices() {
  const [devices, setDevices] = useState([]);
  const [totalDevices, setTotalDevices] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [refreshError, setRefreshError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchDevices = useCallback(async ({ background = false } = {}) => {
    if (background) {
      setIsRefreshing(true);
      setRefreshError(null);
    } else {
      setIsLoading(true);
      setError(null);
    }

    try {
      const response = await adminDevicesService.getDevices();
      const collection = response?.devices || response?.items || [];
      const normalized = (Array.isArray(collection) ? collection : [])
        .map(normalizeDevice)
        .filter(Boolean);
      setDevices(normalized);
      setTotalDevices(response?.total ?? response?.totalCount ?? normalized.length);
      setLastUpdated(new Date());
      if (!background) setError(null);
    } catch (requestError) {
      const message = requestError.message || "Failed to load devices.";
      if (background) {
        setRefreshError(message);
      } else {
        setError(message);
        setDevices([]);
        setTotalDevices(0);
      }
    } finally {
      if (background) setIsRefreshing(false);
      else setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDevices();
    const intervalId = window.setInterval(() => {
      fetchDevices({ background: true });
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [fetchDevices]);

  return {
    devices,
    totalDevices,
    isLoading,
    isRefreshing,
    error,
    refreshError,
    lastUpdated,
    retry: fetchDevices,
  };
}
