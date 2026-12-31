import { useCallback, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "../../../components/layout/AdminLayout";
import AdminRouteGuard from "../../../components/shared/AdminRouteGuard";
import { ConfirmActionModal } from "../../../components/users";
import UsersMobileCards from "../../../components/users/UsersMobileCards";
import UsersPagination from "../../../components/users/UsersPagination";
import UsersTable from "../../../components/users/UsersTable";
import UsersToolbar from "../../../components/users/UsersToolbar";
import { ADMIN_PERMISSIONS } from "../../../constants/permissions";
import useAuthorization from "../../../hooks/useAuthorization";
import useUsers from "../../../hooks/useUsers";
import { adminUsersService } from "../../../services/adminUsersService";
import styles from "./users.module.css";

const EMPTY_CONFIRMATION = {
  isOpen: false,
  title: "",
  message: "",
  confirmLabel: "",
  isDanger: false,
  requireReason: false,
  onConfirm: null,
};

export default function UsersPage() {
  const router = useRouter();
  const { can } = useAuthorization();
  const canManage = can(ADMIN_PERMISSIONS.USERS_MANAGE);
  const { users, totalUsers, totalPages, isLoading, error, page, search, filters, setPage, setSearch, setFilter, retry } = useUsers();
  const [confirmModal, setConfirmModal] = useState(EMPTY_CONFIRMATION);
  const [actionLoading, setActionLoading] = useState(null);
  const [mutationFeedback, setMutationFeedback] = useState(null);

  const closeConfirm = useCallback(() => {
    if (!actionLoading) setConfirmModal(EMPTY_CONFIRMATION);
  }, [actionLoading]);

  const performAction = useCallback(async (actionName, successMessage, actionFn) => {
    if (!canManage) return;
    setActionLoading(actionName);
    setMutationFeedback(null);
    try {
      await actionFn();
      setMutationFeedback({ type: "success", message: successMessage });
      setConfirmModal(EMPTY_CONFIRMATION);
      await retry();
    } catch (actionError) {
      setMutationFeedback({ type: "error", message: actionError.message || "The user action failed. Please try again." });
    } finally {
      setActionLoading(null);
    }
  }, [canManage, retry]);

  const handleUserAction = useCallback((action, user) => {
    if (!canManage) return;
    const name = user.name || "this user";
    if (action === "block") {
      setConfirmModal({ isOpen: true, title: "Block user", message: `Block ${name}? They will lose access to Sentinelr services.`, confirmLabel: "Block user", isDanger: true, requireReason: true, onConfirm: ({ reason }) => performAction("block", `${name} was blocked.`, () => adminUsersService.blockUser(user.id, reason)) });
    } else if (action === "unblock") {
      setConfirmModal({ isOpen: true, title: "Unblock user", message: `Restore access for ${name}?`, confirmLabel: "Unblock user", isDanger: false, requireReason: true, onConfirm: ({ reason }) => performAction("unblock", `${name} was unblocked.`, () => adminUsersService.unblockUser(user.id, reason)) });
    } else if (action === "verify") {
      setConfirmModal({ isOpen: true, title: "Verify account", message: `Mark ${name} as verified?`, confirmLabel: "Verify account", isDanger: false, requireReason: false, onConfirm: () => performAction("verify", `${name} was verified.`, () => adminUsersService.verifyUser(user.id)) });
    }
  }, [canManage, performAction]);

  const handleViewUser = useCallback((user) => router.push(`/dashboard/users/${user.id}`), [router]);

  return (
    <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.USERS_VIEW]}>
      <AdminLayout>
        <main className={styles.page}>
          <header className={styles.pageHeader}>
            <div><h1 className={styles.title}>Users &amp; Families</h1><p className={styles.subtitle}>Review accounts, access status, and recent activity.</p></div>
          </header>

          {mutationFeedback ? <div className={mutationFeedback.type === "success" ? styles.successFeedback : styles.errorFeedback} role="status">{mutationFeedback.message}</div> : null}

          <UsersToolbar search={search} onSearchChange={setSearch} filters={filters} onFilterChange={setFilter} totalUsers={totalUsers} />
          <section className={styles.tableSection} aria-label="Users">
            <UsersTable users={users} isLoading={isLoading} error={error} onRetry={retry} onViewUser={handleViewUser} onUserAction={handleUserAction} canManage={canManage} />
            <UsersMobileCards users={users} isLoading={isLoading} error={error} onRetry={retry} onViewUser={handleViewUser} />
          </section>
          <UsersPagination page={page} totalPages={totalPages} onPageChange={setPage} />

          {canManage ? <ConfirmActionModal {...confirmModal} onCancel={closeConfirm} isLoading={Boolean(actionLoading)} /> : null}
        </main>
      </AdminLayout>
    </AdminRouteGuard>
  );
}
