import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import AdminRouteGuard from "../../../components/shared/AdminRouteGuard";
import AdminLayout from "../../../components/layout/AdminLayout";
import { ADMIN_PERMISSIONS } from "../../../constants/permissions";
import { useAdminAuth } from "../../../context/AuthContext";
import { adminSubscriptionsService } from "../../../services/adminSubscriptionsService";
import { normalizeSubscription } from "../../../utils/subscriptionAdapters";
import {
  SubscriptionActionDialog,
  SubscriptionActions,
  SubscriptionDetailCard,
  SubscriptionInvoices,
  SubscriptionLifecycle,
  SubscriptionLimits,
  SubscriptionPaymentHistory,
} from "../../../components/subscriptions";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import styles from "./detail.module.css";

const SUCCESS_MESSAGES = Object.freeze({
  "change-plan": "Plan change submitted successfully.",
  "extend-trial": "Trial extension submitted successfully.",
  cancel: "Cancellation submitted successfully.",
  reactivate: "Reactivation submitted successfully.",
  "apply-manual-entitlement": "Manual entitlement submitted successfully.",
  "record-offline-payment": "Offline payment recorded successfully.",
});

export default function SubscriptionDetailPage() {
  const router = useRouter();
  const id = Array.isArray(router.query.id) ? router.query.id[0] : router.query.id;
  const { adminUser } = useAdminAuth();
  const canManage = adminUser?.permissions?.includes(ADMIN_PERMISSIONS.SUBSCRIPTIONS_MANAGE) || false;

  const [subscription, setSubscription] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [selectedAction, setSelectedAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const fetchSubscription = useCallback(async ({ showLoading = true } = {}) => {
    if (!id) return;
    if (showLoading) setIsLoading(true);
    setLoadError(null);
    try {
      const response = await adminSubscriptionsService.getSubscriptionDetail(id);
      setSubscription(normalizeSubscription(response?.subscription || response));
    } catch (requestError) {
      setLoadError(requestError.message || "Failed to load the subscription.");
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchSubscription(); }, [fetchSubscription]);

  const openAction = (action) => {
    setActionError(null);
    setFeedback(null);
    setSelectedAction(action);
  };

  const closeAction = () => {
    if (actionLoading) return;
    setSelectedAction(null);
    setActionError(null);
  };

  const submitAction = async (action, payload) => {
    if (!canManage) return;
    setActionLoading(action);
    setActionError(null);
    setFeedback(null);

    try {
      if (action === "change-plan") await adminSubscriptionsService.changePlan(id, { planId: payload.planId, billingCycle: payload.billingCycle });
      else if (action === "extend-trial") await adminSubscriptionsService.extendTrial(id, { days: payload.days });
      else if (action === "cancel") await adminSubscriptionsService.cancelSubscription(id, payload.reason);
      else if (action === "reactivate") await adminSubscriptionsService.reactivate(id, { days: payload.days });
      else if (action === "apply-manual-entitlement") await adminSubscriptionsService.updateEntitlement(id, { days: payload.days, reason: payload.reason });
      else if (action === "record-offline-payment") await adminSubscriptionsService.recordOfflinePayment(id, {
        userId: payload.userId,
        planId: payload.planId,
        billingCycle: payload.billingCycle,
        amount: payload.amount,
        paymentReference: payload.paymentReference,
        notes: payload.notes,
      });
      else throw new Error("Unsupported subscription operation.");

      setSelectedAction(null);
      setFeedback({ type: "success", message: SUCCESS_MESSAGES[action] });
      await fetchSubscription({ showLoading: false });
    } catch (requestError) {
      setActionError(requestError.message || "The operation could not be completed.");
    } finally {
      setActionLoading(null);
    }
  };

  const pageContent = isLoading ? (
    <div className={styles.loadingPage}><div className={styles.loadingSpinner} /></div>
  ) : loadError && !subscription ? (
    <div className={styles.errorCard}><ErrorOutlineIcon className={styles.errorIcon} /><h2 className={styles.errorTitle}>Subscription unavailable</h2><p className={styles.errorMessage}>{loadError}</p><button type="button" className={styles.retryButton} onClick={() => fetchSubscription()}>Retry subscription</button></div>
  ) : (
    <main className={styles.page}>
      <button type="button" className={styles.backLink} onClick={() => router.push("/dashboard/subscriptions")}><ArrowBackOutlinedIcon className={styles.backIcon} />Back to subscriptions</button>
      {feedback ? <div className={styles.successBanner} role="status">{feedback.message}</div> : null}
      {loadError ? <div className={styles.refreshWarning} role="alert"><span>The operation completed, but refreshed details could not be loaded.</span><button type="button" onClick={() => fetchSubscription({ showLoading: false })}>Retry details</button></div> : null}
      <SubscriptionDetailCard subscription={subscription} isLoading={false} />
      <SubscriptionActions subscription={subscription} onAction={openAction} isActionLoading={actionLoading} canManage={canManage} />
      <div className={styles.grid}>
        <SubscriptionLifecycle subscription={subscription} isLoading={false} />
        <SubscriptionLimits subscription={subscription} isLoading={false} />
      </div>
      <SubscriptionPaymentHistory payments={subscription?.payments || null} isLoading={false} />
      <SubscriptionInvoices invoices={subscription?.invoices || null} isLoading={false} />
      <SubscriptionActionDialog action={selectedAction} subscription={subscription} isSubmitting={Boolean(actionLoading)} error={actionError} onClose={closeAction} onSubmit={submitAction} />
    </main>
  );

  return <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.SUBSCRIPTIONS_VIEW]}><AdminLayout>{pageContent}</AdminLayout></AdminRouteGuard>;
}
