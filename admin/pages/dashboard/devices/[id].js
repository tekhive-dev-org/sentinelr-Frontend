import { useCallback, useEffect, useState } from "react";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import { useRouter } from "next/router";
import AdminLayout from "../../../components/layout/AdminLayout";
import AdminRouteGuard from "../../../components/shared/AdminRouteGuard";
import {
  DeviceActions,
  DeviceDetailCard,
  DeviceDetailConnection,
} from "../../../components/devices";
import { ConfirmActionModal } from "../../../components/users";
import { ADMIN_PERMISSIONS } from "../../../constants/permissions";
import useAuthorization from "../../../hooks/useAuthorization";
import { adminDevicesService } from "../../../services/adminDevicesService";
import { normalizeDevice } from "../../../utils/deviceAdapters";
import styles from "./detail.module.css";

const EMPTY_CONFIRMATION = { isOpen: false, title: "", message: "", confirmLabel: "", isDanger: false, requireReason: false, onConfirm: null };

export default function DeviceDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const { can } = useAuthorization();
  const canManage = can(ADMIN_PERMISSIONS.DEVICES_MANAGE);
  const [device, setDevice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [mutationFeedback, setMutationFeedback] = useState(null);
  const [confirmModal, setConfirmModal] = useState(EMPTY_CONFIRMATION);

  const fetchDevice = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      setDevice(normalizeDevice(await adminDevicesService.getDeviceDetail(id)));
    } catch (requestError) {
      setError(requestError.message || "Failed to load device.");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDevice();
  }, [fetchDevice]);

  const performAction = useCallback(async (actionName, successMessage, actionFn) => {
    if (!canManage) return;
    setActionLoading(actionName);
    setMutationFeedback(null);
    try {
      await actionFn();
      setConfirmModal(EMPTY_CONFIRMATION);
      setMutationFeedback({ type: "success", message: successMessage });
      await fetchDevice();
    } catch (actionError) {
      setMutationFeedback({ type: "error", message: actionError.message || "The device action failed. Please try again." });
    } finally {
      setActionLoading(null);
    }
  }, [canManage, fetchDevice]);

  const handleAction = useCallback((actionName) => {
    if (!canManage || !device) return;
    const name = device.name || "this device";
    const actions = {
      revoke: { title: "Revoke device access", message: `Revoke the current access for ${name}?`, confirmLabel: "Revoke access", isDanger: true, requireReason: true, success: `Access for ${name} was revoked.`, request: (reason) => adminDevicesService.revokeDevice(id, reason) },
      unpair: { title: "Unpair device", message: `Unpair ${name}?`, confirmLabel: "Unpair device", isDanger: true, requireReason: true, success: `${name} was unpaired.`, request: (reason) => adminDevicesService.unpairDevice(id, reason) },
      flag: { title: "Flag device", message: `Flag ${name}?`, confirmLabel: "Flag device", isDanger: false, success: `${name} was flagged.`, request: () => adminDevicesService.flagDevice(id) },
    };
    const action = actions[actionName];
    if (!action) return;
    setConfirmModal({
      isOpen: true,
      title: action.title,
      message: action.message,
      confirmLabel: action.confirmLabel,
      isDanger: action.isDanger,
      requireReason: Boolean(action.requireReason),
      onConfirm: ({ reason }) => performAction(actionName, action.success, () => action.request(reason)),
    });
  }, [canManage, device, id, performAction]);

  const closeConfirm = useCallback(() => {
    if (!actionLoading) setConfirmModal(EMPTY_CONFIRMATION);
  }, [actionLoading]);

  if (isLoading) {
    return <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.DEVICES_VIEW]}><AdminLayout><div className={styles.loadingPage}><div className={styles.loadingSpinner} aria-label="Loading device details" /></div></AdminLayout></AdminRouteGuard>;
  }

  if (error && !device) {
    return <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.DEVICES_VIEW]}><AdminLayout><div className={styles.errorCard}><ErrorOutlineIcon className={styles.errorIcon} /><h2 className={styles.errorTitle}>Failed to load device</h2><p className={styles.errorMessage}>{error}</p><button type="button" className={styles.retryButton} onClick={fetchDevice}>Retry</button></div></AdminLayout></AdminRouteGuard>;
  }

  return (
    <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.DEVICES_VIEW]}>
      <AdminLayout>
        <main className={styles.page}>
          <button type="button" className={styles.backLink} onClick={() => router.push("/dashboard/devices")}><ArrowBackOutlinedIcon className={styles.backIcon} /> Back to devices</button>
          {mutationFeedback ? <div className={mutationFeedback.type === "success" ? styles.successFeedback : styles.mutationErrorFeedback} role="status">{mutationFeedback.message}</div> : null}
          <DeviceDetailCard device={device} isLoading={false} />
          {canManage ? <DeviceActions device={device} onAction={handleAction} isActionLoading={actionLoading} /> : null}
          <div className={styles.grid}>
            <DeviceDetailConnection device={device} isLoading={false} />
          </div>
          {canManage ? <ConfirmActionModal {...confirmModal} onCancel={closeConfirm} isLoading={Boolean(actionLoading)} /> : null}
        </main>
      </AdminLayout>
    </AdminRouteGuard>
  );
}
