import { AUDIT_ACTIONS } from "../../utils/auditAdapters";
import styles from "./AuditToolbar.module.css";

const ACTION_OPTIONS = [
  { value: "", label: "All actions" },
  ...AUDIT_ACTIONS.map((action) => ({ value: action, label: action })),
];

export default function AuditToolbar({ filters, onFilterChange, onDateFilterChange, totalEntries }) {
  const handleDateChange = (key, value) => {
    const startDate = key === "startDate" ? value : filters.startDate;
    const endDate = key === "endDate" ? value : filters.endDate;
    onDateFilterChange(startDate, endDate);
  };

  return (
    <section className={styles.toolbar} aria-label="Audit log filters">
      <div className={styles.topRow}>
        <p className={styles.filterHeading}>Filter audit records</p>
        <span className={styles.entryCount}>{totalEntries} {totalEntries === 1 ? "entry" : "entries"}</span>
      </div>
      <div className={styles.filters}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="audit-admin-id">Admin ID</label>
          <input id="audit-admin-id" type="text" className={styles.filterTextInput} value={filters.adminId || ""} onChange={(event) => onFilterChange("adminId", event.target.value.trim())} autoComplete="off" />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="audit-action">Action</label>
          <select id="audit-action" className={styles.filterSelect} value={filters.action || ""} onChange={(event) => onFilterChange("action", event.target.value)}>
            {ACTION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="audit-start-date">Start date</label>
          <input id="audit-start-date" type="date" className={styles.dateInput} value={filters.startDate || ""} max={filters.endDate || undefined} onChange={(event) => handleDateChange("startDate", event.target.value)} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="audit-end-date">End date</label>
          <input id="audit-end-date" type="date" className={styles.dateInput} value={filters.endDate || ""} min={filters.startDate || undefined} onChange={(event) => handleDateChange("endDate", event.target.value)} />
        </div>
      </div>
    </section>
  );
}
