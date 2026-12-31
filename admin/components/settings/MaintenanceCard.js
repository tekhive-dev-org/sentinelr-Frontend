import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import PowerSettingsNewOutlinedIcon from "@mui/icons-material/PowerSettingsNewOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import styles from "./MaintenanceCard.module.css";

function formatTimestamp(value) {
  if (!value) return null;
  return new Date(value).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function MaintenanceCard({ onCommand, isSubmitting = false, canManage = false, lastAction = null }) {
  return (
    <section className={styles.card} aria-labelledby="maintenance-title">
      <header className={styles.header}>
        <span className={styles.headerIcon} aria-hidden="true"><BuildOutlinedIcon fontSize="inherit" /></span>
        <div>
          <h2 id="maintenance-title" className={styles.title}>Maintenance command</h2>
          <p className={styles.subtitle}>Send an enable or disable instruction to the backend.</p>
        </div>
      </header>

      <div className={styles.body}>
        <div className={styles.writeOnlyNotice}>
          <strong>Write-only control</strong>
          <p>The API does not provide the current server maintenance state. These controls send commands only and must not be read as a live status indicator.</p>
        </div>

        {lastAction ? (
          <div className={styles.lastAction} role="status">
            <span>Last action in this browser session</span>
            <strong>{lastAction.enabled ? "Enable" : "Disable"} command sent</strong>
            <time dateTime={lastAction.at}>{formatTimestamp(lastAction.at)}</time>
          </div>
        ) : (
          <p className={styles.noAction}>No maintenance command has been sent in this browser session.</p>
        )}

        {!canManage ? (
          <div className={styles.restrictedBanner}><LockOutlinedIcon className={styles.restrictedIcon} /><span>Maintenance commands require the settings management permission.</span></div>
        ) : (
          <div className={styles.commandGrid}>
            <div className={styles.commandPanel}>
              <div><h3>Enable maintenance</h3><p>Ask the backend to place the platform into maintenance mode.</p></div>
              <button type="button" className={styles.enableButton} onClick={() => onCommand(true)} disabled={isSubmitting}><PowerSettingsNewOutlinedIcon className={styles.buttonIcon} />Enable</button>
            </div>
            <div className={styles.commandPanel}>
              <div><h3>Disable maintenance</h3><p>Ask the backend to restore normal platform access.</p></div>
              <button type="button" className={styles.disableButton} onClick={() => onCommand(false)} disabled={isSubmitting}><PowerSettingsNewOutlinedIcon className={styles.buttonIcon} />Disable</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
