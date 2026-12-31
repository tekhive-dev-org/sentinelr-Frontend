import SwapHorizOutlinedIcon from "@mui/icons-material/SwapHorizOutlined";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import CardGiftcardOutlinedIcon from "@mui/icons-material/CardGiftcardOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import RestoreOutlinedIcon from "@mui/icons-material/RestoreOutlined";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { normalizeStatus } from "../../utils/subscriptionAdapters";
import styles from "./SubscriptionActions.module.css";

const ACTIONS = Object.freeze([
  { key: "change-plan", label: "Change plan", Icon: SwapHorizOutlinedIcon, statuses: ["active", "trialing"] },
  { key: "extend-trial", label: "Extend trial", Icon: CalendarTodayOutlinedIcon, statuses: ["trialing"] },
  { key: "cancel", label: "Cancel", Icon: CancelOutlinedIcon, statuses: ["active", "trialing", "past_due"], danger: true },
  { key: "reactivate", label: "Reactivate", Icon: RestoreOutlinedIcon, statuses: ["cancelled", "expired"] },
  { key: "apply-manual-entitlement", label: "Manual entitlement", Icon: CardGiftcardOutlinedIcon, statuses: ["active"] },
  { key: "record-offline-payment", label: "Offline payment", Icon: AccountBalanceWalletOutlinedIcon, statuses: ["active", "past_due"] },
]);

export default function SubscriptionActions({ subscription, onAction, isActionLoading, canManage }) {
  if (!subscription) return null;

  if (!canManage) {
    return <div className={styles.restricted}><LockOutlinedIcon className={styles.icon} /><span>Subscription operations require the subscriptions management permission.</span></div>;
  }

  const status = normalizeStatus(subscription.status);
  const actions = ACTIONS.filter((action) => action.statuses.includes(status));
  if (!actions.length) return null;

  return (
    <section className={styles.toolbar} aria-labelledby="subscription-actions-title">
      <div><h2 id="subscription-actions-title" className={styles.heading}>Operations</h2><p className={styles.description}>Each operation collects only the payload documented for that endpoint.</p></div>
      <div className={styles.buttons}>
        {actions.map(({ key, label, Icon, danger }) => (
          <button key={key} type="button" className={danger ? styles.dangerButton : styles.actionButton} onClick={() => onAction(key)} disabled={Boolean(isActionLoading)}>
            <Icon className={styles.icon} aria-hidden="true" />{isActionLoading === key ? "Submitting…" : label}
          </button>
        ))}
      </div>
    </section>
  );
}
