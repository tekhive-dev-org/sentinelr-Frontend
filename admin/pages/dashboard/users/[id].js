import { useCallback, useEffect, useState } from "react";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import { useRouter } from "next/router";
import AdminLayout from "../../../components/layout/AdminLayout";
import AdminRouteGuard from "../../../components/shared/AdminRouteGuard";
import {
  ConfirmActionModal,
  UserActions,
  UserDetailActivity,
  UserDetailDevices,
  UserDetailFamily,
  UserDetailProfile,
  UserDetailSOS,
  UserDetailSecurity,
  UserDetailStatus,
  UserDetailSubscription,
} from "../../../components/users";
import { ADMIN_PERMISSIONS } from "../../../constants/permissions";
import { useAdminAuth } from "../../../context/AuthContext";
import useAuthorization from "../../../hooks/useAuthorization";
import { adminUsersService } from "../../../services/adminUsersService";
import { normalizeUser } from "../../../utils/userAdapters";
import styles from "./detail.module.css";

const EMPTY_CONFIRMATION = { isOpen: false, title: "", message: "", confirmLabel: "", isDanger: false, requireReason: false, onConfirm: null };

export default function UserDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const { adminUser } = useAdminAuth();
  const { can } = useAuthorization();
  const canManage = can(ADMIN_PERMISSIONS.USERS_MANAGE);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [mutationFeedback, setMutationFeedback] = useState(null);
  const [confirmModal, setConfirmModal] = useState(EMPTY_CONFIRMATION);

  const fetchUser = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminUsersService.getUserDetail(id);
      setUser(normalizeUser(data?.user || data));
    } catch (requestError) {
      setError(requestError.message || "Failed to load user details");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchUser(); }, [fetchUser]);

  const performAction = useCallback(async (actionName, successMessage, actionFn) => {
    if (!canManage) return;
    setActionLoading(actionName);
    setMutationFeedback(null);
    try {
      await actionFn();
      setConfirmModal(EMPTY_CONFIRMATION);
      setMutationFeedback({ type: "success", message: successMessage });
      await fetchUser();
    } catch (actionError) {
      setMutationFeedback({ type: "error", message: actionError.message || "The user action failed. Please try again." });
    } finally {
      setActionLoading(null);
    }
  }, [canManage, fetchUser]);

  const handleAction = useCallback((actionName, args = {}) => {
    if (!canManage || !user) return;
    const name = user.name || "this user";
    const actions = {
      blockUser: { title: "Block user", message: `Block ${name}? They will lose access to Sentinelr services.`, confirmLabel: "Block user", isDanger: true, requireReason: true, success: `${name} was blocked.`, request: (reason) => adminUsersService.blockUser(id, reason) },
      unblockUser: { title: "Unblock user", message: `Restore access for ${name}?`, confirmLabel: "Unblock user", requireReason: true, success: `${name} was unblocked.`, request: (reason) => adminUsersService.unblockUser(id, reason) },
      verifyUser: { title: "Verify account", message: `Mark ${name} as verified?`, confirmLabel: "Verify account", success: `${name} was verified.`, request: () => adminUsersService.verifyUser(id) },
      rejectUser: { title: "Reject verification", message: `Reject verification for ${name}?`, confirmLabel: "Reject verification", isDanger: true, requireReason: true, success: `${name}'s verification was rejected.`, request: (reason) => adminUsersService.rejectUser(id, reason) },
      suspendUser: { title: "Suspend account", message: `Suspend ${name}?`, confirmLabel: "Suspend account", isDanger: true, requireReason: true, success: `${name} was suspended.`, request: (reason) => adminUsersService.suspendUser(id, { reason, durationDays: args.durationDays || 30 }) },
      restoreUser: { title: "Restore account", message: `Restore ${name} to active status?`, confirmLabel: "Restore account", success: `${name} was restored.`, request: () => adminUsersService.restoreUser(id) },
      deleteUser: { title: "Delete user", message: `Delete ${name}? This action cannot be undone.`, confirmLabel: "Delete user", isDanger: true, success: `${name} was deleted.`, request: () => adminUsersService.deleteUser(id) },
    };
    const action = actions[actionName];
    if (!action) return;
    setConfirmModal({
      isOpen: true,
      title: action.title,
      message: action.message,
      confirmLabel: action.confirmLabel,
      isDanger: Boolean(action.isDanger),
      requireReason: Boolean(action.requireReason),
      onConfirm: ({ reason }) => performAction(actionName, action.success, () => action.request(reason)),
    });
  }, [canManage, id, performAction, user]);

  const closeConfirm = useCallback(() => {
    if (!actionLoading) setConfirmModal(EMPTY_CONFIRMATION);
  }, [actionLoading]);

  if (isLoading) {
    return <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.USERS_VIEW]}><AdminLayout><div className={styles.loadingPage}><div className={styles.loadingSpinner} aria-label="Loading user details" /></div></AdminLayout></AdminRouteGuard>;
  }

  if (error && !user) {
    return <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.USERS_VIEW]}><AdminLayout><div className={styles.errorCard}><ErrorOutlineIcon className={styles.errorIcon} /><h2 className={styles.errorTitle}>Failed to load user</h2><p className={styles.errorMessage}>{error}</p><button type="button" className={styles.retryButton} onClick={fetchUser}>Retry</button></div></AdminLayout></AdminRouteGuard>;
  }

  return (
    <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.USERS_VIEW]}>
      <AdminLayout>
        <main className={styles.page}>
          <button type="button" className={styles.backLink} onClick={() => router.push("/dashboard/users")}><ArrowBackOutlinedIcon className={styles.backIcon} /> Back to users</button>
          {mutationFeedback ? <div className={mutationFeedback.type === "success" ? styles.successFeedback : styles.mutationErrorFeedback} role="status">{mutationFeedback.message}</div> : null}
          <div className={styles.profileHeader}><UserDetailProfile user={user} isLoading={false} /><UserDetailStatus user={user} isLoading={false} /></div>
          {canManage ? <UserActions user={user} currentAdminId={adminUser?.id || null} onAction={handleAction} isActionLoading={actionLoading} /> : null}
          <div className={styles.grid}>
            <UserDetailFamily families={user?.families || null} isLoading={false} />
            <UserDetailDevices devices={user?.devices || null} isLoading={false} />
            <UserDetailSubscription subscription={user?.subscription || null} isLoading={false} />
            <UserDetailActivity activities={user?.recentActivity || null} isLoading={false} />
            <UserDetailSOS incidents={user?.sosIncidents || null} isLoading={false} />
            <UserDetailSecurity events={user?.securityEvents || null} isLoading={false} />
          </div>
          {canManage ? <ConfirmActionModal {...confirmModal} onCancel={closeConfirm} isLoading={Boolean(actionLoading)} /> : null}
        </main>
      </AdminLayout>
    </AdminRouteGuard>
  );
}
