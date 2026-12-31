import { useEffect, useState } from "react";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import { BILLING_CYCLE_OPTIONS } from "../../utils/subscriptionAdapters";
import styles from "./SubscriptionActionDialog.module.css";

const ACTION_CONFIG = Object.freeze({
  "change-plan": { title: "Change plan", submitLabel: "Change plan" },
  "extend-trial": { title: "Extend trial", submitLabel: "Extend trial" },
  cancel: { title: "Cancel subscription", submitLabel: "Cancel subscription", danger: true },
  reactivate: { title: "Reactivate subscription", submitLabel: "Reactivate" },
  "apply-manual-entitlement": { title: "Apply manual entitlement", submitLabel: "Apply entitlement" },
  "record-offline-payment": { title: "Record offline payment", submitLabel: "Record payment" },
});

function getInitialValues(action, subscription) {
  return {
    planId: subscription?.planId || "",
    billingCycle: subscription?.billingCycle || "monthly",
    days: action === "extend-trial" ? "7" : "30",
    reason: "",
    userId: subscription?.userId || "",
    amount: subscription?.amount ?? "",
    paymentReference: "",
    notes: "",
  };
}

export default function SubscriptionActionDialog({ action, subscription, isSubmitting, error, onClose, onSubmit }) {
  const [values, setValues] = useState(() => getInitialValues(action, subscription));
  const config = ACTION_CONFIG[action];

  useEffect(() => { setValues(getInitialValues(action, subscription)); }, [action, subscription]);

  if (!config) return null;

  const setValue = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    const payload = { ...values };
    if ("days" in payload) payload.days = Number(payload.days);
    if (action === "record-offline-payment") payload.amount = Number(payload.amount);
    onSubmit(action, payload);
  };

  const daysField = action === "extend-trial" || action === "reactivate" || action === "apply-manual-entitlement";

  return (
    <div className={styles.backdrop} role="presentation">
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="subscription-action-title">
        <header className={styles.header}>
          <div><h2 id="subscription-action-title" className={styles.title}>{config.title}</h2><p className={styles.subtitle}>{subscription?.userName} · {subscription?.planName}</p></div>
          <button type="button" className={styles.closeButton} onClick={onClose} disabled={isSubmitting} aria-label="Close"><CloseOutlinedIcon /></button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          {action === "change-plan" ? (
            <div className={styles.fieldGrid}>
              <label className={styles.field}><span>Plan ID</span><input value={values.planId} onChange={setValue("planId")} required /></label>
              <label className={styles.field}><span>Billing cycle</span><select value={values.billingCycle} onChange={setValue("billingCycle")} required>{BILLING_CYCLE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
            </div>
          ) : null}

          {daysField ? <label className={styles.field}><span>Number of days</span><input type="number" min="1" step="1" value={values.days} onChange={setValue("days")} required /></label> : null}

          {action === "cancel" || action === "apply-manual-entitlement" ? <label className={styles.field}><span>Reason</span><textarea rows="3" value={values.reason} onChange={setValue("reason")} required /></label> : null}

          {action === "record-offline-payment" ? (
            <div className={styles.fieldGrid}>
              <label className={styles.field}><span>User ID</span><input value={values.userId} onChange={setValue("userId")} required /></label>
              <label className={styles.field}><span>Plan ID</span><input value={values.planId} onChange={setValue("planId")} required /></label>
              <label className={styles.field}><span>Billing cycle</span><select value={values.billingCycle} onChange={setValue("billingCycle")} required>{BILLING_CYCLE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
              <label className={styles.field}><span>Amount</span><input type="number" min="0" step="0.01" value={values.amount} onChange={setValue("amount")} required /></label>
              <label className={`${styles.field} ${styles.fullWidth}`}><span>Payment reference</span><input value={values.paymentReference} onChange={setValue("paymentReference")} required /></label>
              <label className={`${styles.field} ${styles.fullWidth}`}><span>Notes (optional)</span><textarea rows="3" value={values.notes} onChange={setValue("notes")} /></label>
            </div>
          ) : null}

          {action === "cancel" ? <p className={styles.warning}>This sends a cancellation command to the backend and may stop future renewal.</p> : null}
          {error ? <p className={styles.error} role="alert">{error}</p> : null}

          <footer className={styles.actions}>
            <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={isSubmitting}>Back</button>
            <button type="submit" className={config.danger ? styles.dangerButton : styles.primaryButton} disabled={isSubmitting}>{isSubmitting ? "Submitting…" : config.submitLabel}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}
