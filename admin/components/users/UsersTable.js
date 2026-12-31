import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { getInitials } from "../../utils/userAdapters";
import styles from "./UsersTable.module.css";

const STATUS_COLORS = {
  active: "Green",
  blocked: "Red",
  unverified: "Yellow",
  suspended: "Orange",
};

function formatRelativeDate(value) {
  if (!value) return "Never";
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return "Unknown";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function SkeletonRow() {
  return (
    <tr className={styles.row}>
      <td className={styles.cell}><div className={styles.nameCell}><span className={`${styles.skeleton} ${styles.avatarSkeleton}`} /><span className={`${styles.skeleton} ${styles.primarySkeleton}`} /></div></td>
      <td className={styles.cell}><span className={`${styles.skeleton} ${styles.shortSkeleton}`} /></td>
      <td className={styles.cell}><span className={`${styles.skeleton} ${styles.badgeSkeleton}`} /></td>
      <td className={styles.cell}><span className={`${styles.skeleton} ${styles.dateSkeleton}`} /></td>
      <td className={styles.cell}><span className={`${styles.skeleton} ${styles.actionsSkeleton}`} /></td>
    </tr>
  );
}

export default function UsersTable({ users, isLoading, error, onRetry, onViewUser, onUserAction, canManage }) {
  return (
    <div className={styles.wrapper}>
      {error ? (
        <div className={styles.errorBanner} role="alert">
          <ErrorOutlineIcon className={styles.errorIcon} />
          <span className={styles.errorText}>{error}</span>
          <button type="button" className={styles.retryBtn} onClick={onRetry}>
            <ReplayIcon className={styles.retryIcon} /> Retry
          </button>
        </div>
      ) : null}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr className={styles.headerRow}>
              <th className={styles.headerCell}>User</th>
              <th className={styles.headerCell}>Role</th>
              <th className={styles.headerCell}>Status</th>
              <th className={styles.headerCell}>Last activity</th>
              <th className={styles.headerCell}><span className={styles.srOnly}>Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? Array.from({ length: 6 }, (_, index) => <SkeletonRow key={index} />) : null}
            {!isLoading && !error && users.length === 0 ? (
              <tr><td colSpan={5} className={styles.emptyCell}><div className={styles.emptyState}><SearchOffIcon className={styles.emptyIcon} /><p className={styles.emptyTitle}>No users found</p><p className={styles.emptyDesc}>Try changing the search or filters.</p></div></td></tr>
            ) : null}
            {!isLoading && !error ? users.map((user) => {
              const statusType = user.statusType || "unverified";
              const color = STATUS_COLORS[statusType] || "Yellow";
              return (
                <tr key={user.id} className={styles.row} onClick={() => onViewUser(user)}>
                  <td className={styles.cell}>
                    <div className={styles.nameCell}>
                      <span className={styles.avatar}>{getInitials(user.name)}</span>
                      <span className={styles.identity}><strong className={styles.userName}>{user.name}</strong><span className={styles.emailText}>{user.email}</span></span>
                    </div>
                  </td>
                  <td className={styles.cell}><span className={styles.roleText}>{user.role}</span></td>
                  <td className={styles.cell}><span className={`${styles.statusBadge} ${styles[`status${color}`]}`}>{user.status}</span></td>
                  <td className={styles.cell}><time className={styles.lastActive} dateTime={user.lastActive || undefined}>{formatRelativeDate(user.lastActive)}</time></td>
                  <td className={styles.cell}>
                    <div className={styles.actions}>
                      <button type="button" className={styles.iconButton} onClick={(event) => { event.stopPropagation(); onViewUser(user); }} aria-label={`View ${user.name}`}><VisibilityOutlinedIcon /></button>
                      {canManage && !user.verified ? <button type="button" className={styles.iconButton} onClick={(event) => { event.stopPropagation(); onUserAction("verify", user); }} aria-label={`Verify ${user.name}`}><CheckCircleOutlinedIcon /></button> : null}
                      {canManage ? <button type="button" className={styles.iconButton} onClick={(event) => { event.stopPropagation(); onUserAction(user.blocked ? "unblock" : "block", user); }} aria-label={`${user.blocked ? "Unblock" : "Block"} ${user.name}`}>{user.blocked ? <LockOpenOutlinedIcon /> : <BlockOutlinedIcon />}</button> : null}
                    </div>
                  </td>
                </tr>
              );
            }) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
