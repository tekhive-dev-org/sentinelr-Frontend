import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { formatDate, getStatusType } from "../../utils/subscriptionAdapters";
import styles from "./SubscriptionsMobileCards.module.css";

function SkeletonCard() {
  return <div className={styles.card} aria-hidden="true"><span className={styles.skeletonTitle} /><span className={styles.skeletonLine} /><span className={styles.skeletonLine} /></div>;
}

export default function SubscriptionsMobileCards({ subscriptions, isLoading, error, onRetry, onSubscriptionClick }) {
  return (
    <div className={styles.wrapper}>
      {error ? (
        <div className={styles.errorBanner} role="alert"><ErrorOutlineIcon className={styles.errorIcon} /><span>{error}</span><button type="button" className={styles.retryBtn} onClick={onRetry}><ReplayIcon className={styles.retryIcon} />Retry list</button></div>
      ) : null}
      {isLoading ? Array.from({ length: 4 }, (_, index) => <SkeletonCard key={index} />) : null}
      {!isLoading && !error && subscriptions.length === 0 ? <div className={styles.emptyState}><SearchOffIcon className={styles.emptyIcon} /><strong>No subscriptions found</strong><span>Adjust the status or plan filter.</span></div> : null}
      {!isLoading && !error ? subscriptions.map((subscription) => {
        const statusType = getStatusType(subscription.status);
        return (
          <button key={subscription.id} type="button" className={styles.card} onClick={() => onSubscriptionClick(subscription)}>
            <span className={styles.cardHeader}><span className={styles.identity}><strong>{subscription.userName}</strong><small>{subscription.email || "No email"}</small></span><span className={`${styles.statusBadge} ${styles[`status_${statusType}`] || styles.status_unknown}`}>{subscription.statusLabel}</span></span>
            <span className={styles.details}><span><small>Plan</small><strong>{subscription.planName}</strong></span><span><small>Cycle</small><strong>{subscription.billingCycle || "—"}</strong></span><span><small>Period ends</small><strong>{formatDate(subscription.currentPeriodEnd)}</strong></span></span>
          </button>
        );
      }) : null}
    </div>
  );
}
