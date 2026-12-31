import DevicesOutlinedIcon from "@mui/icons-material/DevicesOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchOffIcon from "@mui/icons-material/SearchOff";

import styles from "./DevicesTable.module.css";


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
      <td className={styles.cell}><div className={styles.deviceNameCell}><span className={`${styles.skeleton} ${styles.iconSkeleton}`} /><span className={`${styles.skeleton} ${styles.nameSkeleton}`} /></div></td>
      <td className={styles.cell}><span className={`${styles.skeleton} ${styles.shortSkeleton}`} /></td>
      <td className={styles.cell}><span className={`${styles.skeleton} ${styles.dateSkeleton}`} /></td>
    </tr>
  );
}

export default function DevicesTable({ devices, isLoading, error, onRetry, onDeviceClick }) {
  return (
    <div className={styles.wrapper}>
      {error ? (
        <div className={styles.errorBanner} role="alert">
          <ErrorOutlineIcon className={styles.errorIcon} />
          <span className={styles.errorText}>{error}</span>
          <button type="button" className={styles.retryBtn} onClick={onRetry}><ReplayIcon className={styles.retryIcon} /> Retry</button>
        </div>
      ) : null}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr className={styles.headerRow}><th className={styles.headerCell}>Device</th><th className={styles.headerCell}>Platform</th><th className={styles.headerCell}>Last seen</th></tr></thead>
          <tbody>
            {isLoading ? Array.from({ length: 6 }, (_, index) => <SkeletonRow key={index} />) : null}
            {!isLoading && !error && devices.length === 0 ? (
              <tr><td colSpan={3} className={styles.emptyCell}><div className={styles.emptyState}><SearchOffIcon className={styles.emptyIcon} /><p className={styles.emptyTitle}>No devices returned</p><p className={styles.emptyDesc}>The admin devices API returned an empty list.</p></div></td></tr>
            ) : null}
            {!isLoading && !error ? devices.map((device) => {
              return (
                <tr key={device.id} className={styles.row} onClick={() => onDeviceClick(device)}>
                  <td className={styles.cell}><div className={styles.deviceNameCell}><span className={styles.deviceIcon}><DevicesOutlinedIcon className={styles.deviceIconSvg} /></span><span className={styles.deviceIdentity}><strong className={styles.deviceName}>{device.name}</strong>{device.appVersion ? <span className={styles.appVersion}>App {device.appVersion}</span> : null}</span></div></td>
                  <td className={styles.cell}><span className={styles.secondaryText}>{device.platform || "—"}</span></td>
                  <td className={styles.cell}><time className={styles.mutedText} dateTime={device.lastSeen || undefined}>{formatRelativeDate(device.lastSeen)}</time></td>
                </tr>
              );
            }) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
