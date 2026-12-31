import { useState } from "react";
import AdminRouteGuard from "../../../components/shared/AdminRouteGuard";
import AdminLayout from "../../../components/layout/AdminLayout";
import { ADMIN_PERMISSIONS } from "../../../constants/permissions";
import { useAdminAuth } from "../../../context/AuthContext";
import { adminSettingsService } from "../../../services/adminSettingsService";
import { MaintenanceCard, MaintenanceCommandDialog } from "../../../components/settings";
import styles from "./settings.module.css";

export default function SettingsPage() {
  const { adminUser } = useAdminAuth();
  const canManage = adminUser?.permissions?.includes(ADMIN_PERMISSIONS.SETTINGS_MANAGE) || false;
  const [pendingCommand, setPendingCommand] = useState(null);
  const [lastAction, setLastAction] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const openCommand = (enabled) => {
    if (!canManage) return;
    setError(null);
    setSuccess(null);
    setPendingCommand(enabled);
  };

  const closeCommand = () => {
    if (isSaving) return;
    setPendingCommand(null);
    setError(null);
  };

  const confirmCommand = async ({ enabled, reason }) => {
    if (!canManage) return;
    setIsSaving(true);
    setError(null);
    try {
      await adminSettingsService.toggleMaintenanceMode(enabled, reason);
      const at = new Date().toISOString();
      setLastAction({ enabled, at });
      setSuccess(`${enabled ? "Enable" : "Disable"} maintenance command sent successfully.`);
      setPendingCommand(null);
    } catch (requestError) {
      setError(requestError.message || "The maintenance command could not be sent.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.SETTINGS_VIEW]}>
      <AdminLayout>
        <main className={styles.page}>
          <header className={styles.pageHeader}>
            <h1 className={styles.title}>Maintenance</h1>
            <p className={styles.subtitle}>Issue backend maintenance commands without implying a readable current state.</p>
          </header>
          {success ? <div className={styles.success} role="status">{success}</div> : null}
          <MaintenanceCard onCommand={openCommand} isSubmitting={isSaving} canManage={canManage} lastAction={lastAction} />
          <MaintenanceCommandDialog enabled={pendingCommand} isSubmitting={isSaving} error={error} onCancel={closeCommand} onConfirm={confirmCommand} />
        </main>
      </AdminLayout>
    </AdminRouteGuard>
  );
}
