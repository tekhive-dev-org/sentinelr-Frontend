import { useEffect, useState } from "react";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import styles from "./MaintenanceCommandDialog.module.css";

export default function MaintenanceCommandDialog({ enabled, isSubmitting, error, onCancel, onConfirm }) {
  const [reason, setReason] = useState("");
  const isOpen = typeof enabled === "boolean";
  const command = enabled ? "enable" : "disable";

  useEffect(() => { setReason(""); }, [enabled]);
  if (!isOpen) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    onConfirm({ enabled, reason: reason.trim() });
  };

  return (
    <div className={styles.backdrop} role="presentation">
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="maintenance-command-title">
        <header className={styles.header}>
          <div><h2 id="maintenance-command-title" className={styles.title}>Confirm {command} command</h2><p className={styles.subtitle}>This will send a write-only request to the backend.</p></div>
          <button type="button" className={styles.closeButton} onClick={onCancel} disabled={isSubmitting} aria-label="Close"><CloseOutlinedIcon /></button>
        </header>
        <form className={styles.form} onSubmit={handleSubmit}>
          <p className={enabled ? styles.enableNotice : styles.disableNotice}>
            You are about to send the command to <strong>{command} maintenance mode</strong>. The UI cannot verify the resulting server state.
          </p>
          <label className={styles.field}><span>Reason</span><textarea rows="4" value={reason} onChange={(event) => setReason(event.target.value)} required placeholder={`Why should maintenance mode be ${enabled ? "enabled" : "disabled"}?`} /></label>
          {error ? <p className={styles.error} role="alert">{error}</p> : null}
          <footer className={styles.actions}>
            <button type="button" className={styles.secondaryButton} onClick={onCancel} disabled={isSubmitting}>Back</button>
            <button type="submit" className={enabled ? styles.enableButton : styles.disableButton} disabled={isSubmitting || !reason.trim()}>{isSubmitting ? "Sending…" : `Confirm ${command}`}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}
