import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import AdminRouteGuard from "../components/shared/AdminRouteGuard";
import AdminLayout from "../components/layout/AdminLayout";
import { OverviewStats, TrendCharts, OperationalPanels } from "../components/dashboard";
import { ADMIN_PERMISSIONS } from "../constants/permissions";
import useDashboard from "../hooks/useDashboard";
import styles from "./dashboard.module.css";

export default function Dashboard() {
  const {
    stats,
    trends,
    recentUsers,
    widgetErrors,
    isLoading,
    dateRange,
    setDateRange,
    refreshWidget,
    refreshAll,
    lastRefreshed,
  } = useDashboard();

  return (
    <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.DASHBOARD_VIEW]}>
      <AdminLayout>
        <div className={styles.page}>
          <header className={styles.pageHeader}>
            <div>
              <h1 className={styles.pageTitle}>Admin overview</h1>
              <p className={styles.pageDescription}>
                Monitor the platform and move directly into supported administrative workflows.
              </p>
              {lastRefreshed ? (
                <p className={styles.pageMeta}>Updated {new Date(lastRefreshed).toLocaleTimeString()}</p>
              ) : null}
            </div>
            <button type="button" className={styles.refreshButton} onClick={refreshAll} disabled={isLoading}>
              <RefreshOutlinedIcon className={styles.refreshIcon} />
              {isLoading ? "Refreshing…" : "Refresh"}
            </button>
          </header>

          <OverviewStats
            stats={stats}
            error={widgetErrors.overview}
            isLoading={isLoading}
            onRetry={() => refreshWidget("overview")}
          />

          <TrendCharts
            trends={trends}
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            isLoading={isLoading}
            error={widgetErrors.trends}
            onRetry={() => refreshWidget("trends")}
          />

          <OperationalPanels
            recentUsers={recentUsers}
            isLoading={isLoading}
            error={widgetErrors.recentUsers}
            onRetry={() => refreshWidget("recentUsers")}
          />
        </div>
      </AdminLayout>
    </AdminRouteGuard>
  );
}
