import Link from "next/link";
import styles from "./OperationalPanels.module.css";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export default function OperationalPanels({ recentUsers = [], isLoading, error, onRetry }) {
  const users = Array.isArray(recentUsers) ? recentUsers.slice(0, 6) : [];

  return (
    <section className={styles.panel} aria-labelledby="recent-users-title">
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h2 id="recent-users-title" className={styles.title}>Recent registrations</h2>
          <p className={styles.description}>Latest users returned by the dashboard API.</p>
        </div>
        <Link href="/dashboard/users" className={styles.viewAll}>View users</Link>
      </div>
      <div className={styles.body} aria-busy={isLoading}>
        {isLoading ? <p className={styles.stateMuted} role="status">Loading recent users…</p> : null}
        {!isLoading && error ? (
          <p className={styles.stateText}>
            Recent users could not be loaded.{" "}
            <button type="button" onClick={onRetry}>Retry</button>
          </p>
        ) : null}
        {!isLoading && !error && users.length === 0 ? (
          <p className={styles.stateMuted}>No recent registrations were returned.</p>
        ) : null}
        {!isLoading && !error && users.length > 0 ? (
          <ul className={styles.userList}>
            {users.map((user, index) => (
              <li key={user.id ?? user._id ?? user.email ?? index} className={styles.userItem}>
                <div className={styles.userInfo}>
                  <p className={styles.userName}>{user.name}</p>
                  <p className={styles.userEmail}>{user.email === "-" ? "No email returned" : user.email}</p>
                </div>
                <time className={styles.userDate} dateTime={user.createdAt ?? user.date ?? undefined}>
                  {formatDate(user.createdAt ?? user.date)}
                </time>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
