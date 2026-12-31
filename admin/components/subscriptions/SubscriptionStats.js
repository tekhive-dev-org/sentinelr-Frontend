import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import styles from "./SubscriptionStats.module.css";

function StatSkeleton() {
  return (
    <div className={styles.card} aria-hidden="true">
      <span className={styles.iconSkeleton} />
      <span className={styles.valueSkeleton} />
      <span className={styles.labelSkeleton} />
    </div>
  );
}

export default function SubscriptionStats({ stats, isLoading, error, onRetry }) {
  if (isLoading) {
    return <div className={styles.grid}>{[0, 1, 2].map((key) => <StatSkeleton key={key} />)}</div>;
  }

  if (error) {
    return (
      <div className={styles.error} role="alert">
        <span>Subscription totals could not be loaded.</span>
        <button type="button" className={styles.retryButton} onClick={onRetry}>Retry totals</button>
      </div>
    );
  }

  if (!stats.length) return null;

  return (
    <div className={styles.grid} aria-label="Subscription totals">
      {stats.map((stat) => (
        <article key={stat.key} className={styles.card}>
          <span className={styles.iconBox} aria-hidden="true"><AssessmentOutlinedIcon className={styles.icon} /></span>
          <strong className={styles.value}>{stat.value}</strong>
          <span className={styles.label}>{stat.label}</span>
        </article>
      ))}
    </div>
  );
}
