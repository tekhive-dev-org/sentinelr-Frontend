import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchOffIcon from "@mui/icons-material/SearchOff";

import { formatRelativeTime, getSeverityLabel, getSourceLabel, getStatusLabel } from "../../utils/alertAdapters";
import styles from "./AlertsTable.module.css";


function SkeletonRow() {
  return <tr className={styles.row}>{Array.from({ length: 6 }).map((_, index) => <td key={index} className={styles.cell}><div className={styles.skeletonLine} /></td>)}</tr>;
}

function badgeClass(prefix, value) {
  const suffix = value ? value.replace(/(^|_)(\w)/g, (_, __, character) => character.toUpperCase()) : "Unknown";
  return styles[`${prefix}${suffix}`] || styles[`${prefix}Unknown`];
}

export default function AlertsTable({ alerts, isLoading, error, onRetry, onAlertClick }) {
  return (
    <div className={styles.wrapper}>
      {error ? <div className={styles.errorBanner} role="alert"><ErrorOutlineIcon className={styles.errorIcon} /><span className={styles.errorText}>{error}</span><button type="button" className={styles.retryBtn} onClick={onRetry}><ReplayIcon className={styles.retryIcon} />Retry queue</button></div> : null}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr className={styles.headerRow}><th className={styles.headerCellNonSortable}>Incident</th><th className={styles.headerCellNonSortable}>Person / device</th><th className={styles.headerCellNonSortable}>Severity</th><th className={styles.headerCellNonSortable}>Status</th><th className={styles.headerCellNonSortable}>Source</th><th className={styles.headerCellNonSortable}>Received</th></tr></thead>
          <tbody>
            {isLoading && !alerts.length ? Array.from({ length: 7 }).map((_, index) => <SkeletonRow key={index} />) : null}
            {!isLoading && !error && !alerts.length ? <tr><td colSpan={6} className={styles.emptyCell}><div className={styles.emptyState}><SearchOffIcon className={styles.emptyIcon} /><p className={styles.emptyTitle}>No incidents found</p><p className={styles.emptyDesc}>The admin alerts API returned no incidents.</p></div></td></tr> : null}
            {alerts.map((alert) => (
              <tr key={alert.id} className={alert.status === "active" && ["high", "critical"].includes(alert.severity) ? styles.rowHighlighted : styles.row} onClick={() => onAlertClick(alert)} onKeyDown={(event) => { if (event.key === "Enter") onAlertClick(alert); }} tabIndex={0}>
                <td className={styles.cell}><span className={styles.incidentCode}>{alert.incidentCode || alert.id || "—"}</span><span className={styles.typeText}>{alert.typeLabel}</span></td>
                <td className={styles.cell}><span className={styles.primaryText}>{alert.userName || "Unknown user"}</span><span className={styles.mutedText}>{alert.deviceName || "No device returned"}</span></td>
                <td className={styles.cell}><span className={`${styles.severityBadge} ${badgeClass("severity", alert.severity)}`}>{getSeverityLabel(alert.severity)}</span></td>
                <td className={styles.cell}><span className={`${styles.statusBadge} ${badgeClass("status", alert.status)}`}>{getStatusLabel(alert.status)}</span></td>
                <td className={styles.cell}><span className={styles.secondaryText}>{getSourceLabel(alert.source)}</span></td>
                <td className={styles.cell}><time className={styles.mutedText} dateTime={alert.createdAt || undefined}>{formatRelativeTime(alert.createdAt)}</time></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
