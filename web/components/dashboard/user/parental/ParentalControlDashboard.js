import React, { useState } from 'react';
import Toast from '../../../common/Toast';
import styles from './ParentalControl.module.css';
import { DashboardSkeleton } from '../../../ui/loaders';

// Subcomponents
import ChildProfileSummary from './components/ChildProfileSummary';
import WebFilteringManager from './components/WebFilteringManager';
import AppBlockingManager from './components/AppBlockingManager';
import ParentalTabs from './components/ParentalTabs';

// MUI Icons
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';

// Hooks & Utils
import { useParentalControlDashboard } from './hooks/useParentalControlDashboard';

export default function ParentalControlDashboard() {
  const {
    members,
    selectedMember,
    selectedDevice,
    controls,
    installedApps,
    installedAppsLoading,
    installedAppsError,
    pendingAppPackages,
    pendingCategories,
    isAppBlockingPending,
    loading,
    toast,
    setToast,
    showChildDropdown,
    setShowChildDropdown,
    showAddSite,
    setShowAddSite,
    newSiteUrl,
    setNewSiteUrl,
    siteSearch,
    setSiteSearch,
    isWebFilteringPending,
    pendingSite,
    fetchInstalledApps,
    handleSelectMember,
    handleDeviceChange,
    handleToggleMonitoring,
    handleToggleAppBlocking,
    handleToggleCategory,
    handleToggleApp,
    handleToggleWebFiltering,
    handleAddSite,
    handleRemoveSite,
  } = useParentalControlDashboard();
  const [activeTab, setActiveTab] = useState('apps');

  // Loading State
  if (loading && !controls) {
    return <DashboardSkeleton />;
  }

  // Empty State (no members)
  if (members.length === 0 && !loading) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}><PeopleAltRoundedIcon className={styles.emptyIconSvg} /></div>
          <h3 className={styles.emptyTitle}>No Family Members Found</h3>
          <p className={styles.emptySubtitle}>
            Add family members and pair their devices to start managing parental controls.
          </p>
        </div>
      </div>
    );
  }

  // No paired-device target is available.
  if (!selectedMember || !selectedDevice) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <PeopleAltRoundedIcon className={styles.emptyIconSmallSvg} />
          </div>
          <h3 className={styles.emptyTitle}>No paired device available</h3>
          <p className={styles.emptySubtitle}>
            Pair a child device to start configuring app and website restrictions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Child Profile Header & Selector */}
      <ChildProfileSummary
        members={members}
        selectedMember={selectedMember}
        selectedDevice={selectedDevice}
        controls={controls}
        showChildDropdown={showChildDropdown}
        setShowChildDropdown={setShowChildDropdown}
        handleSelectMember={handleSelectMember}
        handleDeviceChange={handleDeviceChange}
        handleToggleMonitoring={handleToggleMonitoring}
      />

      <ParentalTabs activeTab={activeTab} onChange={setActiveTab} />


      {activeTab === 'apps' && (
        <div role="tabpanel">
          <AppBlockingManager
            appBlocking={controls?.appBlocking}
            installedApps={installedApps}
            installedAppsLoading={installedAppsLoading}
            installedAppsError={installedAppsError}
            pendingAppPackages={pendingAppPackages}
            pendingCategories={pendingCategories}
            isAppBlockingPending={isAppBlockingPending}
            retryInstalledApps={fetchInstalledApps}
            handleToggleAppBlocking={handleToggleAppBlocking}
            handleToggleCategory={handleToggleCategory}
            handleToggleApp={handleToggleApp}
          />
        </div>
      )}

      {activeTab === 'web' && (
        <div role="tabpanel">
          <WebFilteringManager
            webFilter={controls?.webFiltering}
            showAddSite={showAddSite}
            setShowAddSite={setShowAddSite}
            newSiteUrl={newSiteUrl}
            setNewSiteUrl={setNewSiteUrl}
            siteSearch={siteSearch}
            setSiteSearch={setSiteSearch}
            isWebFilteringPending={isWebFilteringPending}
            pendingSite={pendingSite}
            handleToggleWebFiltering={handleToggleWebFiltering}
            handleAddSite={handleAddSite}
            handleRemoveSite={handleRemoveSite}
          />
        </div>
      )}


      {/* Notifications Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
