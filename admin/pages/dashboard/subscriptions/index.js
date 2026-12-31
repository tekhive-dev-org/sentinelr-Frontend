import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import AdminRouteGuard from "../../../components/shared/AdminRouteGuard";
import AdminLayout from "../../../components/layout/AdminLayout";
import { ADMIN_PERMISSIONS } from "../../../constants/permissions";
import useSubscriptions from "../../../hooks/useSubscriptions";
import { adminSubscriptionsService } from "../../../services/adminSubscriptionsService";
import { normalizeSubscriptionStats } from "../../../utils/subscriptionAdapters";
import {
  SubscriptionStats,
  SubscriptionsToolbar,
  SubscriptionsTable,
  SubscriptionsMobileCards,
} from "../../../components/subscriptions";
import UsersPagination from "../../../components/users/UsersPagination";
import styles from "./subscriptions.module.css";

export default function SubscriptionsPage() {
  const router = useRouter();
  const {
    subscriptions,
    totalSubscriptions,
    totalPages,
    isLoading,
    error,
    page,
    status,
    planId,
    setPage,
    setFilter,
    retry,
  } = useSubscriptions();

  const [stats, setStats] = useState([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(false);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(false);
    try {
      const response = await adminSubscriptionsService.getSubscriptionStats();
      setStats(normalizeSubscriptionStats(response));
    } catch {
      setStats([]);
      setStatsError(true);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  const plans = useMemo(() => {
    const availablePlans = new Map();
    subscriptions.forEach((subscription) => {
      if (subscription.planId) availablePlans.set(String(subscription.planId), subscription.planName);
    });
    if (planId && !availablePlans.has(String(planId))) availablePlans.set(String(planId), "Selected plan");
    return Array.from(availablePlans, ([id, name]) => ({ id, name }));
  }, [planId, subscriptions]);

  const handleSubscriptionClick = useCallback((subscription) => {
    router.push(`/dashboard/subscriptions/${subscription.id}`);
  }, [router]);

  return (
    <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.SUBSCRIPTIONS_VIEW]}>
      <AdminLayout>
        <main className={styles.page}>
          <header className={styles.pageHeader}>
            <div>
              <h1 className={styles.title}>Subscriptions</h1>
              <p className={styles.subtitle}>Review subscriptions and perform documented administrative operations.</p>
            </div>
          </header>

          <SubscriptionStats stats={stats} isLoading={statsLoading} error={statsError} onRetry={loadStats} />
          <SubscriptionsToolbar status={status} planId={planId} plans={plans} onFilterChange={setFilter} totalSubscriptions={totalSubscriptions} />

          <section className={styles.tableSection} aria-label="Subscriptions">
            <SubscriptionsTable subscriptions={subscriptions} isLoading={isLoading} error={error} onRetry={retry} onSubscriptionClick={handleSubscriptionClick} />
            <SubscriptionsMobileCards subscriptions={subscriptions} isLoading={isLoading} error={error} onRetry={retry} onSubscriptionClick={handleSubscriptionClick} />
          </section>

          {!error && totalPages > 1 ? <UsersPagination page={page} totalPages={totalPages} onPageChange={setPage} /> : null}
        </main>
      </AdminLayout>
    </AdminRouteGuard>
  );
}
