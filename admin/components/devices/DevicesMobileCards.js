import DevicesOutlinedIcon from "@mui/icons-material/DevicesOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import SearchOffIcon from "@mui/icons-material/SearchOff";

import styles from "./DevicesMobileCards.module.css";


function SkeletonCard() {
  return <div className={styles.card}><span className={`${styles.skeleton} ${styles.iconSkeleton}`} /><div className={styles.cardBody}><span className={`${styles.skeleton} ${styles.nameSkeleton}`} /><span className={`${styles.skeleton} ${styles.metaSkeleton}`} /></div></div>;
}

export default function DevicesMobileCards({ devices, isLoading, error, onRetry, onDeviceClick }) {
  return (
    <div className={styles.wrapper}>
      {error ? <div className={styles.errorBanner} role="alert"><ErrorOutlineIcon className={styles.errorIcon} /><span className={styles.errorText}>{error}</span><button type="button" className={styles.retryBtn} onClick={onRetry}><ReplayIcon className={styles.retryIcon} /> Retry</button></div> : null}
      {isLoading ? Array.from({ length: 4 }, (_, index) => <SkeletonCard key={index} />) : null}
      {!isLoading && !error && devices.length === 0 ? <div className={styles.emptyState}><SearchOffIcon className={styles.emptyIcon} /><p className={styles.emptyTitle}>No devices returned</p><p className={styles.emptyDesc}>The admin devices API returned an empty list.</p></div> : null}
      {!isLoading && !error ? devices.map((device) => {
        return (
          <button type="button" key={device.id} className={styles.card} onClick={() => onDeviceClick(device)}>
            <span className={styles.deviceIcon}><DevicesOutlinedIcon className={styles.deviceIconSvg} /></span>
            <span className={styles.cardBody}>
              <span className={styles.cardTop}><strong className={styles.deviceName}>{device.name}</strong></span>
              <span className={styles.deviceMeta}>{[device.platform, device.appVersion ? `App ${device.appVersion}` : null].filter(Boolean).join(" · ") || "No platform details returned"}</span>
            </span>
          </button>
        );
      }) : null}
    </div>
  );
}
