import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/router";
import AdminRouteGuard from "../../../components/shared/AdminRouteGuard";
import AdminLayout from "../../../components/layout/AdminLayout";
import { ADMIN_PERMISSIONS } from "../../../constants/permissions";
import { adminAlertsService } from "../../../services/adminAlertsService";
import { useAdminAuth } from "../../../context/AuthContext";
import { useAlertNotifications } from "../../../context/AlertNotificationsContext";
import { hasPermission } from "../../../utils/authorization";
import { normalizeAlert } from "../../../utils/alertAdapters";
import { AlertDetailCard, AlertActions } from "../../../components/alerts";
import { ConfirmActionModal } from "../../../components/users";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import styles from "./detail.module.css";

const EMPTY_MODAL = { isOpen: false, title: "", message: "", confirmLabel: "", isDanger: false, requireReason: false, onConfirm: null };

export default function AlertDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const { adminUser } = useAdminAuth();
  const { markAlertViewed, refreshAlerts } = useAlertNotifications();
  const currentAdminId = adminUser?.adminProfile?.id || adminUser?.id;
  const canManage = hasPermission(adminUser, ADMIN_PERMISSIONS.ALERTS_MANAGE);
  const [alert, setAlert] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [mutationFeedback, setMutationFeedback] = useState(null);
  const [confirmModal, setConfirmModal] = useState(EMPTY_MODAL);

  const fetchAlert = useCallback(async ({ background = false } = {}) => {
    if (!id) return;
    if (!background) { setIsLoading(true); setError(null); }
    try {
      const data = await adminAlertsService.getAlertDetail(id);
      const normalizedAlert = normalizeAlert(data?.alert || data?.data?.alert || data?.data || data);
      setAlert(normalizedAlert);
      if (normalizedAlert?.id) markAlertViewed(normalizedAlert.id);
    } catch (requestError) {
      if (!background) setError(requestError.message || "Failed to load incident.");
      else setMutationFeedback({ type: "error", message: requestError.message || "The action completed, but the incident could not be refreshed." });
    } finally {
      if (!background) setIsLoading(false);
    }
  }, [id, markAlertViewed]);

  useEffect(() => { fetchAlert(); }, [fetchAlert]);

  const performAction = useCallback(async (name, successMessage, action) => {
    if (!canManage) return;
    setActionLoading(name);
    setMutationFeedback(null);
    try {
      await action();
      setConfirmModal(EMPTY_MODAL);
      setMutationFeedback({ type: "success", message: successMessage });
      await fetchAlert({ background: true });
      await refreshAlerts({ background: true });
    } catch (actionError) {
      setMutationFeedback({ type: "error", message: actionError.message || "The incident action failed." });
    } finally {
      setActionLoading(null);
    }
  }, [canManage, fetchAlert, refreshAlerts]);

  const handleAction = useCallback((actionName) => {
    if (!canManage) return;
    const configurations = {
      assign: { title: "Assign incident", message: "Assign this incident to yourself?", confirmLabel: "Assign to me", onConfirm: () => performAction("assign", "Incident assigned to you.", () => adminAlertsService.assignAlert(id, currentAdminId)) },
      escalate: { title: "Escalate incident", message: "Escalate this incident to the next response tier?", confirmLabel: "Escalate", isDanger: true, requireReason: true, onConfirm: ({ reason }) => performAction("escalate", "Incident escalated.", () => adminAlertsService.escalateAlert(id, reason)) },
      recordContact: { title: "Mark contacted", message: "Set the contact state to contacted?", confirmLabel: "Mark contacted", onConfirm: () => performAction("recordContact", "Contact state set to contacted.", () => adminAlertsService.recordContactState(id, "contacted")) },
      falseAlarm: { title: "Mark false alarm", message: "Confirm this incident was a false alarm.", confirmLabel: "Mark false alarm", isDanger: true, requireReason: true, onConfirm: ({ reason }) => performAction("falseAlarm", "Incident marked as a false alarm.", () => adminAlertsService.markFalseAlarm(id, reason)) },
      resolve: { title: "Resolve incident", message: "Provide the resolution for this incident.", confirmLabel: "Resolve incident", isDanger: true, requireReason: true, onConfirm: ({ reason }) => performAction("resolve", "Incident resolved.", () => adminAlertsService.resolveAlert(id, reason)) },
      reopen: { title: "Reopen incident", message: "Provide a reason for reopening this incident.", confirmLabel: "Reopen", requireReason: true, onConfirm: ({ reason }) => performAction("reopen", "Incident reopened.", () => adminAlertsService.reopenAlert(id, reason)) },
    };
    if (configurations[actionName]) setConfirmModal({ ...EMPTY_MODAL, ...configurations[actionName], isOpen: true });
  }, [canManage, currentAdminId, id, performAction]);

  const isCritical = ["high", "critical"].includes(alert?.severity) && !["resolved", "false_alarm"].includes(alert?.status);

  if (isLoading && !alert) return <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.ALERTS_VIEW]}><AdminLayout><div className={styles.loadingPage}><div className={styles.loadingSpinner} aria-label="Loading incident details" /></div></AdminLayout></AdminRouteGuard>;
  if (error && !alert) return <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.ALERTS_VIEW]}><AdminLayout><div className={styles.errorCard}><ErrorOutlineIcon className={styles.errorIcon} /><h2 className={styles.errorTitle}>Failed to load incident</h2><p className={styles.errorMessage}>{error}</p><button type="button" className={styles.retryButton} onClick={() => fetchAlert()}>Retry incident</button></div></AdminLayout></AdminRouteGuard>;

  return (
    <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.ALERTS_VIEW]}>
      <AdminLayout><div className={styles.page}>
        <button type="button" className={styles.backLink} onClick={() => router.push("/dashboard/alerts")}><ArrowBackOutlinedIcon className={styles.backIcon} />Back to incidents</button>
        {isCritical ? <div className={styles.urgencyBanner}><WarningAmberOutlinedIcon className={styles.urgencyIcon} />High-severity incident requires attention</div> : null}
        {mutationFeedback ? <div className={mutationFeedback.type === "success" ? styles.successFeedback : styles.errorFeedback} role={mutationFeedback.type === "error" ? "alert" : "status"}>{mutationFeedback.message}</div> : null}
        <AlertDetailCard alert={alert} isLoading={false} />
        <AlertActions alert={alert} onAction={handleAction} isActionLoading={actionLoading} canManage={canManage} />
        <ConfirmActionModal isOpen={confirmModal.isOpen} title={confirmModal.title} message={confirmModal.message} confirmLabel={confirmModal.confirmLabel} isDanger={confirmModal.isDanger} requireReason={confirmModal.requireReason} onConfirm={confirmModal.onConfirm} onCancel={() => setConfirmModal(EMPTY_MODAL)} isLoading={Boolean(actionLoading)} />
      </div></AdminLayout>
    </AdminRouteGuard>
  );
}
