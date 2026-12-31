import { useState, useCallback, useRef } from "react";
import AdminRouteGuard from "../../../components/shared/AdminRouteGuard";
import AdminLayout from "../../../components/layout/AdminLayout";
import { ADMIN_PERMISSIONS } from "../../../constants/permissions";
import useAudit from "../../../hooks/useAudit";
import { adminAuditService } from "../../../services/adminAuditService";
import { normalizeAuditEntry } from "../../../utils/auditAdapters";
import AuditStats from "../../../components/audit/AuditStats";
import AuditToolbar from "../../../components/audit/AuditToolbar";
import AuditTable from "../../../components/audit/AuditTable";
import AuditMobileCards from "../../../components/audit/AuditMobileCards";
import AuditDetailDrawer from "../../../components/audit/AuditDetailDrawer";
import UsersPagination from "../../../components/users/UsersPagination";
import styles from "./audit.module.css";

export default function AuditPage() {
  const { entries, total, totalPages, isLoading, error, page, adminId, action, startDate, endDate, stats, setPage, setFilter, setDateFilter, retry } = useAudit();
  const [drawer, setDrawer] = useState({ isOpen: false, entry: null, entryId: null, isLoading: false, error: null });
  const detailRequestRef = useRef(0);

  const loadEntry = useCallback(async (entryId) => {
    const requestId = ++detailRequestRef.current;
    setDrawer((current) => ({ ...current, isLoading: true, error: null }));
    try {
      const data = await adminAuditService.getEntry(entryId);
      if (requestId !== detailRequestRef.current) return;
      setDrawer((current) => ({ ...current, entry: normalizeAuditEntry(data?.entry || data), isLoading: false }));
    } catch (requestError) {
      if (requestId !== detailRequestRef.current) return;
      setDrawer((current) => ({ ...current, entry: null, isLoading: false, error: requestError.message || "Failed to load audit details." }));
    }
  }, []);

  const handleEntryClick = useCallback((entry) => {
    if (!entry.id) return;
    setDrawer({ isOpen: true, entry: null, entryId: entry.id, isLoading: true, error: null });
    loadEntry(entry.id);
  }, [loadEntry]);

  const closeDrawer = useCallback(() => {
    detailRequestRef.current += 1;
    setDrawer({ isOpen: false, entry: null, entryId: null, isLoading: false, error: null });
  }, []);

  return (
    <AdminRouteGuard permissions={[ADMIN_PERMISSIONS.AUDIT_VIEW]}>
      <AdminLayout><div className={styles.page}>
        <header className={styles.pageHeader}><div><p className={styles.eyebrow}>Governance</p><h1 className={styles.title}>Audit log</h1><p className={styles.subtitle}>Administrative activity returned by the audit API.</p></div></header>
        <AuditStats stats={stats} isLoading={isLoading} />
        <AuditToolbar filters={{ adminId, action, startDate, endDate }} onFilterChange={setFilter} onDateFilterChange={setDateFilter} totalEntries={total} />
        <div className={styles.tableSection}><AuditTable entries={entries} isLoading={isLoading} error={error} onRetry={retry} onEntryClick={handleEntryClick} /><AuditMobileCards entries={entries} isLoading={isLoading} error={error} onRetry={retry} onEntryClick={handleEntryClick} /></div>
        {totalPages > 1 ? <UsersPagination page={page} totalPages={totalPages} onPageChange={setPage} /> : null}
        <AuditDetailDrawer entry={drawer.entry} isOpen={drawer.isOpen} isLoading={drawer.isLoading} error={drawer.error} onRetry={() => loadEntry(drawer.entryId)} onClose={closeDrawer} />
      </div></AdminLayout>
    </AdminRouteGuard>
  );
}
