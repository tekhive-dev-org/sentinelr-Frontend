import { useCallback, useEffect, useRef, useState } from 'react';
import { parentalControlService } from '../../../../../services/parentalControlService';

function toBlockedPackageNames(blockedApps) {
  if (!Array.isArray(blockedApps)) return [];
  return [...new Set(
    blockedApps
      .map(app => typeof app === 'string' ? app : app?.packageName)
      .filter(Boolean)
      .map(String)
  )];
}

function updateAppOverrides(appOverrides, packageName, isBlocked) {
  const entries = Array.isArray(appOverrides) ? appOverrides : [];
  let found = false;
  const nextEntries = entries.map(entry => {
    const entryPackage = entry?.packageName || entry?.package || entry?.bundleId;
    if (String(entryPackage || '') !== packageName) return entry;
    found = true;
    return { ...entry, packageName, isBlocked };
  });

  if (!found) nextEntries.push({ packageName, isBlocked });
  return nextEntries;
}

function updateCategoryBlocked(categoryBlocked, category, enabled) {
  const entries = Array.isArray(categoryBlocked) ? categoryBlocked : [];
  const usesRichEntries = entries.some(entry => entry && typeof entry === 'object');
  let found = false;
  const nextEntries = entries.reduce((result, entry) => {
    const entryCategory = typeof entry === 'string' ? entry : entry?.category;
    if (entryCategory !== category) {
      result.push(entry);
      return result;
    }

    found = true;
    if (typeof entry === 'string') {
      if (enabled) result.push(entry);
    } else if (entry && typeof entry === 'object') {
      result.push({ ...entry, enabled });
    }
    return result;
  }, []);

  if (!found && enabled) {
    nextEntries.push(usesRichEntries ? { category, enabled: true } : category);
  }
  return nextEntries;
}

function getPushNotification(response) {
  return response?.data?.pushNotification || null;
}

export function useAppBlocking({
  selectedMember,
  selectedDevice,
  controls,
  setControls,
  showToast,
}) {
  const [installedApps, setInstalledApps] = useState([]);
  const [installedAppsLoading, setInstalledAppsLoading] = useState(false);
  const [installedAppsError, setInstalledAppsError] = useState(null);
  const [pendingAppPackages, setPendingAppPackages] = useState([]);
  const [pendingCategories, setPendingCategories] = useState([]);
  const [isAppBlockingPending, setIsAppBlockingPending] = useState(false);

  const installedAppsRequestRef = useRef(0);
  const appBlockingRef = useRef(null);
  const appBlockingQueueRef = useRef(Promise.resolve());
  const selectionRef = useRef({ userId: null, deviceId: null });
  const pendingAppPackagesRef = useRef(new Set());
  const pendingCategoriesRef = useRef(new Set());
  const appBlockingPendingRef = useRef(false);

  useEffect(() => {
    appBlockingRef.current = controls?.appBlocking || null;
  }, [controls?.appBlocking]);

  useEffect(() => {
    selectionRef.current = {
      userId: selectedMember?.userId ?? null,
      deviceId: selectedDevice?.deviceId ?? null,
    };
  }, [selectedMember?.userId, selectedDevice?.deviceId]);

  const showMutationResult = useCallback((response, successMessage) => {
    const pushNotification = getPushNotification(response);
    if (pushNotification?.skipped === true) {
      showToast('Settings saved, but the device will sync later.', 'info');
      return;
    }
    if (pushNotification?.sent === true) {
      showToast(successMessage);
      return;
    }
    showToast('Settings saved successfully.');
  }, [showToast]);

  const queueAppBlockingMutation = useCallback((operation) => {
    const request = appBlockingQueueRef.current.then(operation);
    appBlockingQueueRef.current = request.catch(() => {});
    return request;
  }, []);

  const fetchInstalledApps = useCallback(async () => {
    const deviceId = selectedDevice?.deviceId;
    const requestId = ++installedAppsRequestRef.current;

    if (!deviceId) {
      setInstalledApps([]);
      setInstalledAppsError(null);
      setInstalledAppsLoading(false);
      return;
    }

    setInstalledAppsLoading(true);
    setInstalledAppsError(null);
    try {
      const data = await parentalControlService.getInstalledApps(deviceId);
      if (requestId !== installedAppsRequestRef.current) return;
      if (!data.success) {
        setInstalledApps([]);
        setInstalledAppsError('Installed apps could not be loaded.');
        return;
      }
      setInstalledApps(data.apps);
    } catch {
      if (requestId !== installedAppsRequestRef.current) return;
      setInstalledApps([]);
      setInstalledAppsError('Installed apps could not be loaded.');
    } finally {
      if (requestId === installedAppsRequestRef.current) {
        setInstalledAppsLoading(false);
      }
    }
  }, [selectedDevice?.deviceId]);

  useEffect(() => {
    fetchInstalledApps();
  }, [fetchInstalledApps]);

  useEffect(() => {
    const refreshVisibleInventory = () => {
      if (document.visibilityState === 'visible') {
        fetchInstalledApps();
      }
    };

    document.addEventListener('visibilitychange', refreshVisibleInventory);
    return () => {
      document.removeEventListener('visibilitychange', refreshVisibleInventory);
    };
  }, [fetchInstalledApps]);

  const resetAppBlockingState = useCallback((userId = null, deviceId = null) => {
    selectionRef.current = { userId, deviceId };
    installedAppsRequestRef.current += 1;
    setInstalledApps([]);
    setInstalledAppsError(null);
    setInstalledAppsLoading(false);
  }, []);

  const handleToggleAppBlocking = async () => {
    if (!selectedMember || !selectedDevice || appBlockingPendingRef.current) return;

    const userId = selectedMember.userId;
    const deviceId = selectedDevice.deviceId;
    const nextEnabled = !Boolean(appBlockingRef.current?.enabled);
    appBlockingPendingRef.current = true;
    setIsAppBlockingPending(true);

    try {
      await queueAppBlockingMutation(async () => {
        if (
          selectionRef.current.userId !== userId ||
          selectionRef.current.deviceId !== deviceId
        ) return;

        const current = appBlockingRef.current || {};
        const response = await parentalControlService.updateAppBlocking(
          userId,
          deviceId,
          {
            enabled: nextEnabled,
            blockedApps: toBlockedPackageNames(current.blockedApps),
            categoryBlocked: Array.isArray(current.categoryBlocked)
              ? current.categoryBlocked
              : [],
          }
        );
        const nextAppBlocking = { ...current, enabled: nextEnabled };
        appBlockingRef.current = nextAppBlocking;
        setControls(prev => prev ? { ...prev, appBlocking: nextAppBlocking } : prev);
        showMutationResult(
          response,
          `App blocking ${nextEnabled ? 'enabled' : 'disabled'}`
        );
      });
    } catch {
      showToast('Failed to update app blocking', 'error');
    } finally {
      appBlockingPendingRef.current = false;
      setIsAppBlockingPending(false);
    }
  };

  const handleToggleCategory = async (category, currentEnabled) => {
    if (!selectedMember || !selectedDevice || !category) return;
    if (pendingCategoriesRef.current.has(category)) return;

    const userId = selectedMember.userId;
    const deviceId = selectedDevice.deviceId;
    const nextEnabled = !Boolean(currentEnabled);
    pendingCategoriesRef.current.add(category);
    setPendingCategories([...pendingCategoriesRef.current]);

    try {
      await queueAppBlockingMutation(async () => {
        if (
          selectionRef.current.userId !== userId ||
          selectionRef.current.deviceId !== deviceId
        ) return;

        const response = await parentalControlService.toggleCategoryBlock(
          userId,
          deviceId,
          category,
          nextEnabled
        );
        const current = appBlockingRef.current || {};
        const nextAppBlocking = {
          ...current,
          categoryBlocked: updateCategoryBlocked(
            current.categoryBlocked,
            category,
            nextEnabled
          ),
        };
        appBlockingRef.current = nextAppBlocking;
        setControls(prev => prev ? { ...prev, appBlocking: nextAppBlocking } : prev);
        showMutationResult(
          response,
          `${category} blocking ${nextEnabled ? 'enabled' : 'disabled'}`
        );
      });
    } catch {
      showToast('Failed to update category', 'error');
    } finally {
      pendingCategoriesRef.current.delete(category);
      setPendingCategories([...pendingCategoriesRef.current]);
    }
  };

  const handleToggleApp = async (packageName) => {
    if (!selectedMember || !selectedDevice || !packageName) return;
    if (pendingAppPackagesRef.current.has(packageName)) return;

    const userId = selectedMember.userId;
    const deviceId = selectedDevice.deviceId;
    const current = appBlockingRef.current || {};
    const blockedApps = toBlockedPackageNames(current.blockedApps);
    const isBlocked = blockedApps.includes(packageName);
    const nextBlockedApps = isBlocked
      ? blockedApps.filter(item => item !== packageName)
      : [...blockedApps, packageName];
    const optimisticAppBlocking = {
      ...current,
      blockedApps: nextBlockedApps,
      appOverrides: updateAppOverrides(
        current.appOverrides,
        packageName,
        !isBlocked
      ),
    };

    pendingAppPackagesRef.current.add(packageName);
    setPendingAppPackages([...pendingAppPackagesRef.current]);
    appBlockingRef.current = optimisticAppBlocking;
    setControls(prev => prev ? { ...prev, appBlocking: optimisticAppBlocking } : prev);

    try {
      await queueAppBlockingMutation(async () => {
        if (
          selectionRef.current.userId !== userId ||
          selectionRef.current.deviceId !== deviceId
        ) return;

        const response = await parentalControlService.toggleAppBlock(
          userId,
          deviceId,
          packageName,
          !isBlocked
        );
        showMutationResult(response, `App ${isBlocked ? 'unblocked' : 'blocked'}`);
      });
    } catch {
      if (
        selectionRef.current.userId === userId &&
        selectionRef.current.deviceId === deviceId
      ) {
        const latest = appBlockingRef.current || {};
        const latestBlockedApps = toBlockedPackageNames(latest.blockedApps);
        const rollbackBlockedApps = isBlocked
          ? [...new Set([...latestBlockedApps, packageName])]
          : latestBlockedApps.filter(item => item !== packageName);
        const rolledBackAppBlocking = {
          ...latest,
          blockedApps: rollbackBlockedApps,
          appOverrides: updateAppOverrides(
            latest.appOverrides,
            packageName,
            isBlocked
          ),
        };
        appBlockingRef.current = rolledBackAppBlocking;
        setControls(prev => prev ? { ...prev, appBlocking: rolledBackAppBlocking } : prev);
      }
      showToast('Failed to update app block', 'error');
    } finally {
      pendingAppPackagesRef.current.delete(packageName);
      setPendingAppPackages([...pendingAppPackagesRef.current]);
    }
  };

  return {
    installedApps,
    installedAppsLoading,
    installedAppsError,
    pendingAppPackages,
    pendingCategories,
    isAppBlockingPending,
    fetchInstalledApps,
    resetAppBlockingState,
    handleToggleAppBlocking,
    handleToggleCategory,
    handleToggleApp,
  };
}
