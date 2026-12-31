import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";
import { formatDateTime } from "../../utils/auditAdapters";
import styles from "./AuditTable.module.css";

function SkeletonRow() {
  return <tr className={styles.row}>{Array.from({ length: 6 }).map((_, index) => <td key={index} className={styles.cell}><div className={styles.skeletonLine} /></td>)}</tr>;
}

export default function AuditTable({ entries, isLoading, error, onRetry, onEntryClick }) {
  return (
    <div className={styles.wrapper}>
      {error ? <div className={styles.errorBanner} role="alert"><ErrorOutlineIcon className={styles.errorIcon} /><span className={styles.errorText}>{error}</span><button type="button" className={styles.retryBtn} onClick={onRetry}><ReplayIcon className={styles.retryIcon} />Retry log</button></div> : null}
      <div className={styles.tableWrap}><table className={styles.table}><thead><tr className={styles.headerRow}><th className={styles.headerCell}>Time</th><th className={styles.headerCell}>Admin</th><th className={styles.headerCell}>Action</th><th className={styles.headerCell}>Target</th><th className={styles.headerCell}>Summary</th><th className={styles.headerCell}><span className={styles.srOnly}>Details</span></th></tr></thead><tbody>
        {isLoading && !entries.length ? Array.from({ length: 8 }).map((_, index) => <SkeletonRow key={index} />) : null}
        {!isLoading && !error && !entries.length ? <tr><td colSpan={6} className={styles.emptyCell}><div className={styles.emptyState}><SearchOffIcon className={styles.emptyIcon} /><p className={styles.emptyTitle}>No audit records found</p><p className={styles.emptyDesc}>Adjust the admin, action, or date filters.</p></div></td></tr> : null}
        {entries.map((entry) => <tr key={entry.id} className={styles.row}><td className={styles.cell}><time className={styles.mutedText} dateTime={entry.timestamp || undefined}>{formatDateTime(entry.timestamp)}</time></td><td className={styles.cell}><span className={styles.primaryText}>{entry.actor || "Unknown admin"}</span>{entry.actorId ? <span className={styles.mutedText}>{entry.actorId}</span> : null}</td><td className={styles.cell}><span className={styles.actionPill}>{entry.actionLabel}</span></td><td className={styles.cell}><span className={styles.secondaryText}>{entry.resource || "—"}{entry.resourceId ? ` · ${entry.resourceId}` : ""}</span>{entry.outcome ? <span className={styles.mutedText}>{entry.outcomeLabel}</span> : null}</td><td className={styles.cell}><span className={styles.summary}>{entry.summary || "—"}</span></td><td className={styles.cell}><button type="button" className={styles.detailsBtn} onClick={() => onEntryClick(entry)} aria-label={`View details for ${entry.actionLabel}`}><ArrowForwardIosIcon className={styles.detailsIcon} /></button></td></tr>)}
      </tbody></table></div>
    </div>
  );
}
