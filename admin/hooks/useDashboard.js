import { useCallback, useEffect, useState } from "react";
import { dashboardService } from "../services/dashboardService";
import { normalizeUser } from "../utils/userAdapters";

function toDashboardStats(data = {}) {
  return {
    total: data.totalUsers ?? data.allUsers ?? data.total ?? null,
    blocked: data.blockedUsers ?? data.blocked ?? null,
    verified: data.verifiedUsers ?? data.verified ?? null,
    activeSOS: data.activeSOSIncidents ?? data.activeSOS ?? data.sosIncidents ?? null,
  };
}

export default function useDashboard() {
  const [stats, setStats] = useState(toDashboardStats());
  const [trends, setTrends] = useState({});
  const [recentUsers, setRecentUsers] = useState([]);
  const [widgetErrors, setWidgetErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState("7d");
  const [lastRefreshed, setLastRefreshed] = useState(null);

  const fetchDashboard = useCallback(async () => {
    setIsLoading(true);
    const [statsResult, trendsResult, usersResult] = await Promise.allSettled([
      dashboardService.getStats(),
      dashboardService.getTrends({ period: dateRange }),
      dashboardService.getRecentUsers(),
    ]);
    const errors = {};

    if (statsResult.status === "fulfilled") setStats(toDashboardStats(statsResult.value));
    else errors.overview = "Dashboard statistics are unavailable.";

    if (trendsResult.status === "fulfilled") setTrends(trendsResult.value || {});
    else errors.trends = "Dashboard trends are unavailable.";

    if (usersResult.status === "fulfilled") {
      setRecentUsers((usersResult.value?.users || []).map(normalizeUser).filter(Boolean));
    }
    else errors.recentUsers = "Recent registrations are unavailable.";

    setWidgetErrors(errors);
    setLastRefreshed(new Date());
    setIsLoading(false);
  }, [dateRange]);

  const refreshWidget = useCallback(async (key) => {
    setWidgetErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    try {
      if (key === "overview") setStats(toDashboardStats(await dashboardService.getStats()));
      if (key === "trends") setTrends((await dashboardService.getTrends({ period: dateRange })) || {});
      if (key === "recentUsers") {
        const response = await dashboardService.getRecentUsers();
        setRecentUsers((response?.users || []).map(normalizeUser).filter(Boolean));
      }
      setLastRefreshed(new Date());
    } catch {
      setWidgetErrors((current) => ({ ...current, [key]: "This section could not be refreshed." }));
    }
  }, [dateRange]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return {
    stats,
    trends,
    recentUsers,
    widgetErrors,
    isLoading,
    dateRange,
    setDateRange,
    refreshWidget,
    refreshAll: fetchDashboard,
    lastRefreshed,
  };
}
