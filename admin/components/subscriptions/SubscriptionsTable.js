import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { formatDate, getStatusType } from "../../utils/subscriptionAdapters";
import styles from "./SubscriptionsTable.module.css";

function SkeletonRow() {
  return (
    <tr className={styles.row} aria-hidden="true">
      <td className={styles.cell}><span className={`${styles.skeleton} ${styles.skeletonWide}`} /></td>
      <td className={styles.cell}><span className={styles.skeleton} /></td>
      <td className={styles.cell}><span className={styles.badgeSkeleton} /></td>
      <td className={styles.cell}><span className={styles.skeleton} /></td>
      <td className={styles.cell}><span className={styles.skeleton} /></td>
    </tr>
  );
}

export default function SubscriptionsTable({ subscriptions, isLoading, error, onRetry, onSubscriptionClick }) {
  return (
    <div className={styles.wrapper}>
      {error ? (
        <div className={styles.errorBanner} role="alert">
          <ErrorOutlineIcon className={styles.errorIcon} />
          <span className={styles.errorText}>{error}</span>
          <button type="button" className={styles.retryBtn} onClick={onRetry}><ReplayIcon className={styles.retryIcon} />Retry list</button>
        </div>
      ) : null}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr className={styles.headerRow}>
              <th className={styles.headerCell}>Subscriber</th>
              <th className={styles.headerCell}>Plan</th>
              <th className={styles.headerCell}>Status</th>
              <th className={styles.headerCell}>Billing cycle</th>
              <th className={styles.headerCell}>Period ends</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? Array.from({ length: 6 }, (_, index) => <SkeletonRow key={index} />) : null}
            {!isLoading && !error && subscriptions.length === 0 ? (
              <tr><td colSpan={5} className={styles.emptyCell}><SearchOffIcon className={styles.emptyIcon} /><strong>No subscriptions found</strong><span>Adjust the status or plan filter.</span></td></tr>
            ) : null}
            {!isLoading && !error ? subscriptions.map((subscription) => {
              const statusType = getStatusType(subscription.status);
              return (
                <tr key={subscription.id} className={styles.row} onClick={() => onSubscriptionClick(subscription)}>
                  <td className={styles.cell}><strong className={styles.primary}>{subscription.userName}</strong><span className={styles.secondary}>{subscription.email || "No email"}</span></td>
                  <td className={styles.cell}>{subscription.planName}</td>
                  <td className={styles.cell}><span className={`${styles.statusBadge} ${styles[`status_${statusType}`] || styles.status_unknown}`}>{subscription.statusLabel}</span></td>
                  <td className={styles.cell}>{subscription.billingCycle || "—"}</td>
                  <td className={styles.cell}>{formatDate(subscription.currentPeriodEnd)}</td>
                </tr>
              );
            }) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
