import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { getInitials } from "../../utils/userAdapters";
import styles from "./UsersMobileCards.module.css";

const STATUS_COLORS = { active: "Green", blocked: "Red", unverified: "Yellow", suspended: "Orange" };

function SkeletonCard() {
  return <div className={styles.card}><span className={`${styles.skeleton} ${styles.avatarSkeleton}`} /><div className={styles.cardInfo}><span className={`${styles.skeleton} ${styles.nameSkeleton}`} /><span className={`${styles.skeleton} ${styles.emailSkeleton}`} /><span className={`${styles.skeleton} ${styles.badgeSkeleton}`} /></div></div>;
}

export default function UsersMobileCards({ users, isLoading, error, onRetry, onViewUser }) {
  return (
    <div className={styles.wrapper}>
      {error ? <div className={styles.errorBanner} role="alert"><ErrorOutlineIcon className={styles.errorIcon} /><span className={styles.errorText}>{error}</span><button type="button" className={styles.retryBtn} onClick={onRetry}><ReplayIcon className={styles.retryIcon} /> Retry</button></div> : null}
      {isLoading ? Array.from({ length: 4 }, (_, index) => <SkeletonCard key={index} />) : null}
      {!isLoading && !error && users.length === 0 ? <div className={styles.emptyState}><SearchOffIcon className={styles.emptyIcon} /><p className={styles.emptyTitle}>No users found</p><p className={styles.emptyDesc}>Try changing the search or filters.</p></div> : null}
      {!isLoading && !error ? users.map((user) => {
        const color = STATUS_COLORS[user.statusType] || "Yellow";
        return (
          <button type="button" key={user.id} className={styles.card} onClick={() => onViewUser(user)}>
            <span className={styles.avatar}>{getInitials(user.name)}</span>
            <span className={styles.cardInfo}>
              <span className={styles.cardHeader}><strong className={styles.userName}>{user.name}</strong><span className={`${styles.statusBadge} ${styles[`status${color}`]}`}>{user.status}</span></span>
              <span className={styles.userEmail}>{user.email}</span>
              <span className={styles.roleText}>{user.role}</span>
            </span>
          </button>
        );
      }) : null}
    </div>
  );
}
