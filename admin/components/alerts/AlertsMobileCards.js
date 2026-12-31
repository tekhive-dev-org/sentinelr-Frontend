import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { formatRelativeTime, getSeverityLabel, getSourceLabel, getStatusLabel } from "../../utils/alertAdapters";
import styles from "./AlertsMobileCards.module.css";

function SkeletonCard() {
  return <div className={styles.card}><div className={styles.skeletonWide} /><div className={styles.skeletonMedium} /><div className={styles.skeletonShort} /></div>;
}

function badgeClass(prefix, value) {
  const suffix = value ? value.replace(/(^|_)(\w)/g, (_, __, character) => character.toUpperCase()) : "Unknown";
  return styles[`${prefix}${suffix}`] || styles[`${prefix}Unknown`];
}

export default function AlertsMobileCards({ alerts, isLoading, error, onRetry, onAlertClick }) {
  return (
    <div className={styles.wrapper}>
      {error ? <div className={styles.errorBanner} role="alert"><ErrorOutlineIcon className={styles.errorIcon} /><span className={styles.errorText}>{error}</span><button type="button" className={styles.retryBtn} onClick={onRetry}><ReplayIcon className={styles.retryIcon} />Retry</button></div> : null}
      {isLoading && !alerts.length ? Array.from({ length: 5 }).map((_, index) => <SkeletonCard key={index} />) : null}
      {!isLoading && !error && !alerts.length ? <div className={styles.emptyState}><SearchOffIcon className={styles.emptyIcon} /><p className={styles.emptyTitle}>No incidents found</p><p className={styles.emptyDesc}>Adjust the supported queue filters and try again.</p></div> : null}
      {alerts.map((alert) => (
        <button key={alert.id} type="button" className={alert.status === "active" && ["high", "critical"].includes(alert.severity) ? styles.cardHighlighted : styles.card} onClick={() => onAlertClick(alert)}>
          <span className={styles.cardTop}><span className={styles.incidentCode}>{alert.incidentCode || alert.id || "—"}</span><time className={styles.timeText} dateTime={alert.createdAt || undefined}>{formatRelativeTime(alert.createdAt)}</time></span>
          <span className={styles.identity}><strong>{alert.userName || "Unknown user"}</strong><span>{alert.deviceName || "No device returned"}</span></span>
          <span className={styles.cardBottom}><span className={`${styles.severityBadge} ${badgeClass("severity", alert.severity)}`}>{getSeverityLabel(alert.severity)}</span><span className={`${styles.statusBadge} ${badgeClass("status", alert.status)}`}>{getStatusLabel(alert.status)}</span><span className={styles.sourceText}>{getSourceLabel(alert.source)}</span></span>
        </button>
      ))}
    </div>
  );
}
