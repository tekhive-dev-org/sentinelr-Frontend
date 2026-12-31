import { SUBSCRIPTION_STATUS_OPTIONS } from "../../utils/subscriptionAdapters";
import styles from "./SubscriptionsToolbar.module.css";

export default function SubscriptionsToolbar({
  status,
  planId,
  plans,
  onFilterChange,
  totalSubscriptions,
}) {
  return (
    <section className={styles.toolbar} aria-label="Subscription filters">
      <div className={styles.summary}>
        <div>
          <h2 className={styles.heading}>Subscription directory</h2>
          <p className={styles.description}>Filter using the status and plan parameters supported by the API.</p>
        </div>
        <span className={styles.subscriptionCount}>
          {totalSubscriptions} subscription{totalSubscriptions === 1 ? "" : "s"}
        </span>
      </div>

      <div className={styles.filters}>
        <label className={styles.field}>
          <span className={styles.label}>Status</span>
          <select
            className={styles.filterSelect}
            value={status}
            onChange={(event) => onFilterChange("status", event.target.value)}
          >
            <option value="">All statuses</option>
            {SUBSCRIPTION_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>

        <label className={styles.field}>
          <span className={styles.label}>Plan</span>
          <select
            className={styles.filterSelect}
            value={planId}
            onChange={(event) => onFilterChange("planId", event.target.value)}
          >
            <option value="">All plans</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>{plan.name}</option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
