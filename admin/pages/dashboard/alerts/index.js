import { useCallback } from "react";
import { useRouter } from "next/router";
import AdminRouteGuard from "../../../components/shared/AdminRouteGuard";
import AdminLayout from "../../../components/layout/AdminLayout";
import { ADMIN_PERMISSIONS } from "../../../constants/permissions";
import useAlerts from "../../../hooks/useAlerts";
import AlertsTable from "../../../components/alerts/AlertsTable";
import AlertsMobileCards from "../../../components/alerts/AlertsMobileCards";
import styles from "./alerts.module.css";

export default function AlertsPage() {
  const router = useRouter();
  const {
    alerts,
    unreadCount,
    isLoading,
    isRefreshing,
    error,
    retry,
  } = useAlerts();

  const handleAlertClick = useCallback((alert) => {
    if (alert.id) router.push(`/dashboard/alerts/${alert.id}`);
  }, [router]);

  return (
    <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.ALERTS_VIEW]}>
      <AdminLayout>
        <div className={styles.page}>
          <header className={styles.pageHeader}>
            <div><p className={styles.eyebrow}>Operations</p><h1 className={styles.title}>Incident queue</h1><p className={styles.subtitle}>Review and respond to alerts returned by the admin API.</p></div>
            <div className={styles.queueState} aria-live="polite"><span className={styles.liveDot} aria-hidden="true" />{isLoading ? "Loading alerts…" : `${unreadCount} unread`}{isRefreshing ? <span className={styles.refreshing}>Refreshing…</span> : null}</div>
          </header>

          <div className={styles.tableSection}>
            <AlertsTable alerts={alerts} isLoading={isLoading} error={error} onRetry={retry} onAlertClick={handleAlertClick} />
            <AlertsMobileCards alerts={alerts} isLoading={isLoading} error={error} onRetry={retry} onAlertClick={handleAlertClick} />
          </div>
        </div>
      </AdminLayout>
    </AdminRouteGuard>
  );
}
