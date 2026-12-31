import { useEffect, useCallback, useRef } from "react";
import CloseIcon from "@mui/icons-material/Close";
import ReplayIcon from "@mui/icons-material/Replay";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { formatDateTime } from "../../utils/auditAdapters";
import styles from "./AuditDetailDrawer.module.css";

function serialize(value) {
  if (value == null) return "—";
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

export default function AuditDetailDrawer({ entry, isOpen, isLoading, error, onRetry, onClose }) {
  const drawerRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);

  const handleKeyDown = useCallback((event) => {
    if (event.key === "Escape") { event.preventDefault(); onClose(); return; }
    if (event.key !== "Tab" || !drawerRef.current) return;
    const focusableElements = drawerRef.current.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (!focusableElements.length) return;
    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement;
    closeButtonRef.current?.focus();
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
      previousFocusRef.current?.focus();
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;
  const hasChanges = entry?.before != null || entry?.after != null;

  return (
    <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside ref={drawerRef} className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby="audit-drawer-title" aria-describedby={error ? "audit-drawer-error" : undefined}>
        <header className={styles.header}><div><p className={styles.eyebrow}>Audit record</p><h2 id="audit-drawer-title" className={styles.headerTitle}>{entry?.actionLabel || "Record details"}</h2></div><button ref={closeButtonRef} type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close audit details"><CloseIcon className={styles.closeIcon} /></button></header>
        {isLoading ? <div className={styles.statePanel} role="status"><div className={styles.loadingSpinner} aria-hidden="true" /><p>Loading record details…</p></div> : null}
        {!isLoading && error ? <div className={styles.statePanel} role="alert" id="audit-drawer-error"><p className={styles.errorText}>{error}</p><button type="button" className={styles.retryButton} onClick={onRetry}><ReplayIcon className={styles.retryIcon} />Retry details</button></div> : null}
        {!isLoading && !error && entry ? <div className={styles.body}>
          <section className={styles.summaryGrid}><div><p className={styles.sectionLabel}>Timestamp</p><p className={styles.sectionValue}>{formatDateTime(entry.timestamp)}</p></div><div><p className={styles.sectionLabel}>Outcome</p><p className={styles.sectionValue}>{entry.outcome ? entry.outcomeLabel : "Not returned"}</p></div><div><p className={styles.sectionLabel}>Admin</p><p className={styles.sectionValue}>{entry.actor || "Unknown admin"}</p>{entry.actorId ? <p className={styles.sectionMono}>{entry.actorId}</p> : null}</div><div><p className={styles.sectionLabel}>Target</p><p className={styles.sectionValue}>{entry.resource || "Not returned"}</p>{entry.resourceId ? <p className={styles.sectionMono}>{entry.resourceId}</p> : null}</div></section>
          {entry.summary ? <section className={styles.section}><h3 className={styles.sectionLabel}>Summary</h3><p className={styles.reasonText}>{entry.summary}</p></section> : null}
          {entry.reason ? <section className={styles.section}><h3 className={styles.sectionLabel}>Reason</h3><p className={styles.reasonText}>{entry.reason}</p></section> : null}
          {hasChanges ? <section className={styles.section}><h3 className={styles.sectionLabel}>Changes</h3><div className={styles.changeGrid}><div className={styles.changeCol}><p className={styles.changeColLabel}>Before</p><pre className={styles.changeColContent}>{serialize(entry.before)}</pre></div><div className={styles.changeCol}><p className={styles.changeColLabel}>After</p><pre className={styles.changeColContent}>{serialize(entry.after)}</pre></div></div></section> : null}
          {(entry.correlationId || entry.ipAddress || entry.deviceInfo) ? <section className={styles.section}><h3 className={styles.sectionLabel}>Technical details</h3><dl className={styles.techGrid}>{entry.correlationId ? <div className={styles.techRow}><dt className={styles.techLabel}>Correlation ID</dt><dd className={styles.techValue}>{entry.correlationId}</dd></div> : null}{entry.ipAddress ? <div className={styles.techRow}><dt className={styles.techLabel}>IP address</dt><dd className={styles.techValue}>{entry.ipAddress}</dd></div> : null}{entry.deviceInfo ? <div className={styles.techRow}><dt className={styles.techLabel}>Device</dt><dd className={styles.techValue}>{entry.deviceInfo}</dd></div> : null}</dl></section> : null}
          {entry.resourceLink ? <a href={entry.resourceLink} className={styles.deepLink}><OpenInNewIcon className={styles.deepLinkIcon} />Open resource</a> : null}
        </div> : null}
      </aside>
    </div>
  );
}
