import React from 'react';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import SportsEsportsRoundedIcon from '@mui/icons-material/SportsEsportsRounded';
import GroupRoundedIcon from '@mui/icons-material/GroupRounded';
import MovieRoundedIcon from '@mui/icons-material/MovieRounded';
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded';
import FacebookRoundedIcon from '@mui/icons-material/FacebookRounded';
import ChatRoundedIcon from '@mui/icons-material/ChatRounded';
import SmartphoneRoundedIcon from '@mui/icons-material/SmartphoneRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import styles from '../ParentalControl.module.css';
import { useInstalledAppsView } from '../hooks/useInstalledAppsView';
import InstalledAppsList from './InstalledAppsList';
import AppsPagination from './AppsPagination';

const CATEGORY_CONFIG = {
  Gaming: { icon: <SportsEsportsRoundedIcon />, className: 'categoryIconRed' },
  'Social Media': { icon: <GroupRoundedIcon />, className: 'categoryIconYellow' },
  Entertainment: { icon: <MovieRoundedIcon />, className: 'categoryIconYellow' },
  TikTok: { icon: <MusicNoteRoundedIcon />, className: 'categoryIconPurple' },
  Facebook: { icon: <FacebookRoundedIcon />, className: 'categoryIconPurple' },
  WhatsApp: { icon: <ChatRoundedIcon />, className: 'categoryIconYellow' },
};
const DEFAULT_CATEGORY = { icon: <SmartphoneRoundedIcon />, className: 'categoryIconNeutral' };

function buildCategoryRows(categoryBlocked, installedApps) {
  const rows = new Map();

  installedApps.forEach(app => {
    const category = app.category || 'Uncategorized';
    const current = rows.get(category) || { category, enabled: false, appsDetected: 0 };
    rows.set(category, { ...current, appsDetected: current.appsDetected + 1 });
  });

  const configuredCategories = Array.isArray(categoryBlocked) ? categoryBlocked : [];
  configuredCategories.forEach(entry => {
    const category = typeof entry === 'string' ? entry : entry?.category;
    if (!category) return;
    const current = rows.get(category) || { category, enabled: false, appsDetected: 0 };
    rows.set(category, {
      ...current,
      ...(entry && typeof entry === 'object' ? entry : {}),
      category,
      enabled: typeof entry === 'string' ? true : Boolean(entry.enabled),
      appsDetected: current.appsDetected || Number(entry?.appsDetected) || 0,
    });
  });

  return [...rows.values()].sort((a, b) => a.category.localeCompare(b.category));
}

export default function AppBlockingManager({
  appBlocking = null,
  installedApps = [],
  installedAppsLoading = false,
  installedAppsError = null,
  pendingAppPackages = [],
  pendingCategories = [],
  isAppBlockingPending = false,
  retryInstalledApps = () => {},
  handleToggleAppBlocking = () => {},
  handleToggleCategory = () => {},
  handleToggleApp = () => {},
}) {
  const appView = useInstalledAppsView(installedApps, appBlocking?.blockedApps);
  if (!appBlocking) return null;

  const categoryRows = buildCategoryRows(appBlocking.categoryBlocked, installedApps);

  return (
    <div className={styles.appBlockingContainer}>
      <h3 className={styles.sectionTitle}>
        <SecurityRoundedIcon />
        App Blocking
      </h3>

      <div className={styles.categoryList}>
        <div className={styles.categoryItem}>
          <div className={styles.categoryInfo}>
            <div className={`${styles.categoryIcon} ${styles.categoryIconPurple}`}>
              <SecurityRoundedIcon />
            </div>
            <div className={styles.categoryDetails}>
              <span className={styles.categoryName}>Enable app blocking</span>
              <span className={styles.categoryMeta}>
                {appBlocking.enabled
                  ? 'Selected apps and categories are blocked.'
                  : 'Restrictions are saved but not currently enforced.'}
              </span>
            </div>
          </div>
          <label
            className={`${styles.toggleSwitch} ${isAppBlockingPending ? styles.togglePending : ''}`}
          >
            <input
              type="checkbox"
              className={styles.toggleInput}
              checked={Boolean(appBlocking.enabled)}
              disabled={isAppBlockingPending}
              aria-label="Enable app blocking"
              onChange={handleToggleAppBlocking}
            />
            <span className={styles.toggleSlider} />
          </label>
        </div>
      </div>

      <details className={styles.compactDisclosure}>
        <summary>Category rules ({categoryRows.length})</summary>
        <div className={styles.categoryList}>
          {categoryRows.length === 0 ? (
            <span className={styles.emptyListText}>No app categories are available yet.</span>
          ) : categoryRows.map(cat => {
            const config = CATEGORY_CONFIG[cat.category] || DEFAULT_CATEGORY;
            const isPending = pendingCategories.includes(cat.category);
            return (
              <div key={cat.category} className={styles.categoryItem}>
                <div className={styles.categoryInfo}>
                  <div className={`${styles.categoryIcon} ${styles[config.className]}`}>
                    {config.icon}
                  </div>
                  <div className={styles.categoryDetails}>
                    <span className={styles.categoryName}>{cat.category}</span>
                    <span className={styles.categoryMeta}>{cat.appsDetected} apps detected</span>
                  </div>
                </div>
                <label className={`${styles.toggleSwitch} ${isPending ? styles.togglePending : ''}`}>
                  <input
                    type="checkbox"
                    className={styles.toggleInput}
                    checked={Boolean(cat.enabled)}
                    disabled={isPending}
                    aria-label={`Block ${cat.category} apps`}
                    onChange={() => handleToggleCategory(cat.category, cat.enabled)}
                  />
                  <span className={styles.toggleSlider} />
                </label>
              </div>
            );
          })}
        </div>
      </details>

      <div className={styles.appsSectionHeader}>
        <div>
          <h4 className={styles.appListTitle}>Installed Apps</h4>
          <span className={styles.compactMeta}>
            {appView.filteredCount} shown · {appView.blockedCount} blocked · {installedApps.length} reported
          </span>
        </div>
        <button type="button" className={styles.retryAppsButton} onClick={retryInstalledApps}>
          Refresh
        </button>
      </div>

      <div className={styles.appsToolbar}>
        <label className={styles.appsSearchField}>
          <SearchRoundedIcon />
          <input
            type="search"
            value={appView.query}
            placeholder="Search apps or package names"
            aria-label="Search installed apps"
            onChange={(event) => appView.setQuery(event.target.value)}
          />
        </label>
        <select
          value={appView.statusFilter}
          aria-label="Filter apps by blocking status"
          onChange={(event) => appView.setStatusFilter(event.target.value)}
        >
          <option value="all">All apps</option>
          <option value="blocked">Blocked only</option>
        </select>
        <select
          value={appView.categoryFilter}
          aria-label="Filter apps by category"
          onChange={(event) => appView.setCategoryFilter(event.target.value)}
        >
          <option value="all">All categories</option>
          {appView.categories.map(category => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
        <select
          value={appView.appTypeFilter}
          aria-label="Filter user or system apps"
          onChange={(event) => appView.setAppTypeFilter(event.target.value)}
        >
          <option value="all">All types</option>
          <option value="user">User apps</option>
          <option value="system">System apps</option>
        </select>
      </div>

      <div className={styles.categoryList}>
        <InstalledAppsList
          apps={appView.visibleApps}
          blockedApps={appBlocking.blockedApps}
          isLoading={installedAppsLoading}
          error={installedAppsError}
          pendingAppPackages={pendingAppPackages}
          emptyMessage={
            installedApps.length > 0
              ? 'No apps match the selected filters.'
              : 'No installed apps were reported by this device.'
          }
          onRetry={retryInstalledApps}
          onToggleApp={handleToggleApp}
        />
      </div>

      {appView.filteredCount > 0 && (
        <AppsPagination
          page={appView.page}
          totalPages={appView.totalPages}
          pageSize={appView.pageSize}
          onPageChange={appView.setPage}
          onPageSizeChange={appView.updatePageSize}
        />
      )}
    </div>
  );
}
