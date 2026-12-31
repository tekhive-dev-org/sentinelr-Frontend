import React from 'react';
import AppsRoundedIcon from '@mui/icons-material/AppsRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SmartphoneRoundedIcon from '@mui/icons-material/SmartphoneRounded';
import styles from '../ParentalControl.module.css';

function toBlockedPackageNames(blockedApps) {
  if (!Array.isArray(blockedApps)) return new Set();
  return new Set(
    blockedApps
      .map(app => typeof app === 'string' ? app : app?.packageName)
      .filter(Boolean)
      .map(String)
  );
}

export default function InstalledAppsList({
  apps = [],
  blockedApps = [],
  isLoading = false,
  error = null,
  pendingAppPackages = [],
  emptyMessage = 'No installed apps were reported by this device.',
  onRetry = () => {},
  onToggleApp = () => {},
}) {
  const blockedPackages = toBlockedPackageNames(blockedApps);

  if (isLoading) {
    return (
      <div className={styles.installedAppsState} role="status">
        <AppsRoundedIcon />
        <span>Loading installed apps…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.installedAppsState} role="alert">
        <span>{error}</span>
        <button type="button" className={styles.retryAppsButton} onClick={onRetry}>
          <RefreshRoundedIcon />
          Retry
        </button>
      </div>
    );
  }

  if (apps.length === 0) {
    return (
      <div className={styles.installedAppsState}>
        <AppsRoundedIcon />
        <span>{emptyMessage}</span>
        <button type="button" className={styles.retryAppsButton} onClick={onRetry}>
          <RefreshRoundedIcon />
          Refresh
        </button>
      </div>
    );
  }

  return (
    <div className={styles.installedAppsList}>
      {apps.map(app => {
        const packageName = String(app.packageName);
        const isBlocked = blockedPackages.has(packageName);
        const isPending = pendingAppPackages.includes(packageName);
        return (
          <div key={packageName} className={styles.categoryItem}>
            <div className={styles.categoryInfo}>
              <div className={`${styles.categoryIcon} ${styles.categoryIconNeutral}`}>
                <SmartphoneRoundedIcon />
              </div>
              <div className={styles.categoryDetails}>
                <span className={styles.categoryName}>{app.name || packageName}</span>
                <span className={styles.appPackageName}>{packageName}</span>
                <span className={styles.appMetadata}>
                  <span>{app.category || 'Uncategorized'}</span>
                  <span>{app.isSystemApp ? 'System app' : 'User app'}</span>
                </span>
              </div>
            </div>
            <label className={`${styles.toggleSwitch} ${isPending ? styles.togglePending : ''}`}>
              <input
                type="checkbox"
                className={styles.toggleInput}
                checked={isBlocked}
                disabled={isPending}
                aria-label={`${isBlocked ? 'Unblock' : 'Block'} ${app.name || packageName}`}
                onChange={() => onToggleApp(packageName)}
              />
              <span className={styles.toggleSlider} />
            </label>
          </div>
        );
      })}
    </div>
  );
}
