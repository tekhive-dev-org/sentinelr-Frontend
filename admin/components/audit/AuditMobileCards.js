import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { formatDateTime } from "../../utils/auditAdapters";
import styles from "./AuditMobileCards.module.css";

function SkeletonCard() {
  return <div className={styles.card}><div className={styles.skeletonWide} /><div className={styles.skeletonMedium} /><div className={styles.skeletonShort} /></div>;
}

export default function AuditMobileCards({ entries, isLoading, error, onRetry, onEntryClick }) {
  return <div className={styles.wrapper}>
    {error ? <div className={styles.errorBanner} role="alert"><ErrorOutlineIcon className={styles.errorIcon} /><span className={styles.errorText}>{error}</span><button type="button" className={styles.retryBtn} onClick={onRetry}><ReplayIcon className={styles.retryIcon} />Retry</button></div> : null}
    {isLoading && !entries.length ? Array.from({ length: 5 }).map((_, index) => <SkeletonCard key={index} />) : null}
    {!isLoading && !error && !entries.length ? <div className={styles.emptyState}><SearchOffIcon className={styles.emptyIcon} /><p className={styles.emptyTitle}>No audit records found</p><p className={styles.emptyDesc}>Adjust the admin, action, or date filters.</p></div> : null}
    {entries.map((entry) => <button key={entry.id} type="button" className={styles.card} onClick={() => onEntryClick(entry)}><span className={styles.cardTop}><span className={styles.actionPill}>{entry.actionLabel}</span><time className={styles.timestamp} dateTime={entry.timestamp || undefined}>{formatDateTime(entry.timestamp)}</time></span><span className={styles.actor}>{entry.actor || "Unknown admin"}{entry.actorId ? ` · ${entry.actorId}` : ""}</span>{entry.summary ? <span className={styles.summary}>{entry.summary}</span> : null}<span className={styles.cardBottom}>{entry.resource || "No target returned"}{entry.outcome ? ` · ${entry.outcomeLabel}` : ""}</span></button>)}
  </div>;
}
