import { useAlertNotifications } from "../context/AlertNotificationsContext";

export default function useAlerts() {
  const {
    alerts,
    unreadCount,
    isLoading,
    isRefreshing,
    error,
    refreshAlerts,
  } = useAlertNotifications();

  return {
    alerts,
    totalAlerts: alerts.length,
    unreadCount,
    isLoading,
    isRefreshing,
    error,
    retry: refreshAlerts,
  };
}
