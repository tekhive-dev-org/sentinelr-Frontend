import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "../../../components/layout/AdminLayout";
import AdminRouteGuard from "../../../components/shared/AdminRouteGuard";
import DevicesMobileCards from "../../../components/devices/DevicesMobileCards";
import DevicesStats from "../../../components/devices/DevicesStats";
import DevicesTable from "../../../components/devices/DevicesTable";
import { ADMIN_PERMISSIONS } from "../../../constants/permissions";
import useDevices from "../../../hooks/useDevices";
import { adminDevicesService } from "../../../services/adminDevicesService";
import styles from "./devices.module.css";

export default function DevicesPage() {
  const router = useRouter();
  const {
    devices,
    totalDevices,
    isLoading,
    isRefreshing,
    error,
    refreshError,
    lastUpdated,
    retry,
  } = useDevices();
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(false);

  const loadStats = useCallback(async ({ background = false } = {}) => {
    if (!background) setStatsLoading(true);
    setStatsError(false);
    try {
      setStats(await adminDevicesService.getDeviceStats());
    } catch {
      if (!background) setStats(null);
      setStatsError(true);
    } finally {
      if (!background) setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    const intervalId = window.setInterval(() => loadStats({ background: true }), 30000);
    return () => window.clearInterval(intervalId);
  }, [loadStats]);

  const handleDeviceClick = useCallback((device) => {
    if (device.id) router.push(`/dashboard/devices/${device.id}`);
  }, [router]);

  return (
    <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.DEVICES_VIEW]}>
      <AdminLayout>
        <main className={styles.page}>
          <header className={styles.pageHeader}>
            <div>
              <h1 className={styles.title}>Devices</h1>
              <p className={styles.subtitle}>Review devices returned by the admin devices API.</p>
            </div>
            {!isLoading && !error ? (
              <div className={styles.statusMeta}>
                <p className={styles.resultCount}>{totalDevices} device{totalDevices === 1 ? "" : "s"}</p>
                <p className={styles.refreshState} aria-live="polite">
                  {isRefreshing
                    ? "Refreshing from API…"
                    : lastUpdated
                      ? `Updated ${lastUpdated.toLocaleTimeString()}`
                      : "Waiting for API"}
                </p>
              </div>
            ) : null}
          </header>

          {refreshError ? <p className={styles.refreshWarning} role="status">Live refresh failed. Showing the last successful API response.</p> : null}

          <DevicesStats stats={stats} isLoading={statsLoading} error={statsError} onRetry={loadStats} />

          <section className={styles.tableSection} aria-label="Devices">
            <DevicesTable devices={devices} isLoading={isLoading} error={error} onRetry={retry} onDeviceClick={handleDeviceClick} />
            <DevicesMobileCards devices={devices} isLoading={isLoading} error={error} onRetry={retry} onDeviceClick={handleDeviceClick} />
          </section>
        </main>
      </AdminLayout>
    </AdminRouteGuard>
  );
}
