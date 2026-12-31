import { useState, useEffect, useCallback, useRef } from 'react';
import { parentalControlService } from '../../../../../services/parentalControlService';
import { useParentalControlsSubscription } from '../../../../../context/RealtimeSubscriptionContext';
import { useAppBlocking } from './useAppBlocking';

function normalizeDomain(value) {
  const input = String(value || '').trim();
  if (!input) return null;
  try {
    const parsed = new URL(
      /^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `https://${input}`
    );
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    return parsed.hostname.toLowerCase().replace(/\.$/, '') || null;
  } catch {
    return null;
  }
}

function getBlockedSites(response, fallback) {
  const payload = response?.data || response || {};
  const sites = payload.blockedSites ?? payload.blockedWebsites;
  return Array.isArray(sites) ? sites.map(normalizeDomain).filter(Boolean) : fallback;
}

export function useParentalControlDashboard() {
  // State
  const [members, setMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [controls, setControls] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // UI state
  const [showChildDropdown, setShowChildDropdown] = useState(false);
  const [showAddSite, setShowAddSite] = useState(false);
  const [newSiteUrl, setNewSiteUrl] = useState('');
  const [siteSearch, setSiteSearch] = useState('');
  const [isWebFilteringPending, setIsWebFilteringPending] = useState(false);
  const [pendingSite, setPendingSite] = useState(null);
  const appMutationPendingRef = useRef(false);

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }

  const {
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
  } = useAppBlocking({
    selectedMember,
    selectedDevice,
    controls,
    setControls,
    showToast,
  });

  useEffect(() => {
    appMutationPendingRef.current =
      pendingAppPackages.length > 0 ||
      pendingCategories.length > 0 ||
      isAppBlockingPending;
  }, [isAppBlockingPending, pendingAppPackages, pendingCategories]);

  // Fetch Members
  const fetchMembers = useCallback(async () => {
    try {
      const data = await parentalControlService.getMembers();
      const mems = data.members || [];
      setMembers(mems);
    } catch {
      showToast('Failed to load family members', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch Controls
  const fetchControls = useCallback(async () => {
    if (!selectedMember || !selectedDevice) return;
    const appMutationWasPending = appMutationPendingRef.current;
    try {
      setLoading(true);
      // Use device-status for the richest available data; fall back to getControls
      const data = await parentalControlService
        .getDeviceStatus(selectedMember.userId, selectedDevice.deviceId)
        .catch(() =>
          parentalControlService.getControls(selectedMember.userId, selectedDevice.deviceId)
        );
      const remoteControls = data.controls || null;
      setControls(previousControls => {
        const preserveLocalAppState =
          appMutationWasPending || appMutationPendingRef.current;
        if (!remoteControls || !preserveLocalAppState || !previousControls?.appBlocking) {
          return remoteControls;
        }
        return {
          ...remoteControls,
          appBlocking: previousControls.appBlocking,
        };
      });
    } catch {
      showToast('Failed to load parental controls', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedMember, selectedDevice]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);
  useEffect(() => {
    if (selectedDevice || members.length === 0) return;
    const member = selectedMember?.devices?.length
      ? selectedMember
      : members.find(candidate => candidate.devices?.length > 0);
    const device = member?.devices?.[0];
    if (!member || !device) return;

    resetAppBlockingState(member.userId, device.deviceId);
    setSelectedMember(member);
    setSelectedDevice(device);
  }, [members, resetAppBlockingState, selectedDevice, selectedMember]);
  useEffect(() => { if (selectedMember && selectedDevice) fetchControls(); }, [fetchControls]);

  // ─── Real-time Subscriptions ────────────────────────────────────────────────

  // Re-fetch controls whenever the ParentalControls table changes
  useParentalControlsSubscription(() => {
    if (selectedMember && selectedDevice) {
      fetchControls();
    }
  }, [selectedMember, selectedDevice, fetchControls]);


  // Handlers
  const handleSelectMember = (member) => {
    resetAppBlockingState(member?.userId ?? null, null);
    setSelectedMember(member);
    setSelectedDevice(null);
    setControls(null);
    setShowChildDropdown(false);
  };

  const handleDeviceChange = (e) => {
    const dev = selectedMember?.devices?.find(d => d.deviceId === e.target.value);
    resetAppBlockingState(
      selectedMember?.userId ?? null,
      dev?.deviceId ?? null
    );
    setSelectedDevice(dev || null);
    setControls(null);
  };

  const handleToggleMonitoring = async () => {
    if (!controls || !selectedMember) return;
    try {
      const newVal = !controls.isMonitoring;
      await parentalControlService.toggleMonitoring(
        selectedMember.userId,
        newVal,
        selectedDevice?.deviceId
      );
      setControls(prev => ({ ...prev, isMonitoring: newVal }));
      showToast(`Monitoring ${newVal ? 'enabled' : 'disabled'}`);
    } catch {
      showToast('Failed to toggle monitoring', 'error');
    }
  };


  const handleToggleWebFiltering = async () => {
    if (!selectedMember || !selectedDevice || isWebFilteringPending) return;
    const current = controls?.webFiltering || {};
    const nextEnabled = !Boolean(current.enabled);
    setIsWebFilteringPending(true);
    try {
      await parentalControlService.updateWebFiltering(
        selectedMember.userId,
        selectedDevice.deviceId,
        {
          enabled: nextEnabled,
          blockedSites: current.blockedSites || current.blockedWebsites || [],
          safeSearchEnabled: Boolean(current.safeSearchEnabled),
          categoryBlocked: Array.isArray(current.categoryBlocked) ? current.categoryBlocked : [],
        }
      );
      setControls(prev => ({
        ...prev,
        webFiltering: { ...prev.webFiltering, enabled: nextEnabled },
      }));
      showToast(`Web filtering ${nextEnabled ? 'enabled' : 'disabled'}`);
    } catch {
      showToast('Failed to update web filtering', 'error');
    } finally {
      setIsWebFilteringPending(false);
    }
  };

  const handleAddSite = async (event) => {
    event?.preventDefault?.();
    if (!selectedMember || !selectedDevice || pendingSite) return;
    const domain = normalizeDomain(newSiteUrl);
    if (!domain) {
      showToast('Enter a valid website domain', 'error');
      return;
    }
    const current = controls?.webFiltering || {};
    const existingSites = (current.blockedSites || current.blockedWebsites || [])
      .map(normalizeDomain)
      .filter(Boolean);
    if (existingSites.includes(domain)) {
      showToast('This website is already blocked', 'info');
      return;
    }

    setPendingSite(domain);
    try {
      const result = await parentalControlService.addBlockedSite(
        selectedMember.userId,
        selectedDevice.deviceId,
        domain
      );
      const fallbackSites = [...existingSites, domain];
      const blockedSites = getBlockedSites(result, fallbackSites);
      if (!current.enabled) {
        await parentalControlService.updateWebFiltering(
          selectedMember.userId,
          selectedDevice.deviceId,
          {
            enabled: true,
            blockedSites,
            safeSearchEnabled: Boolean(current.safeSearchEnabled),
            categoryBlocked: Array.isArray(current.categoryBlocked) ? current.categoryBlocked : [],
          }
        );
      }
      setControls(prev => ({
        ...prev,
        webFiltering: { ...prev.webFiltering, enabled: true, blockedSites },
      }));
      setNewSiteUrl('');
      setShowAddSite(false);
      showToast('Website blocked');
    } catch {
      showToast('Failed to block website', 'error');
    } finally {
      setPendingSite(null);
    }
  };

  const handleRemoveSite = async (url) => {
    if (!selectedMember || !selectedDevice || pendingSite) return;
    const domain = normalizeDomain(url);
    if (!domain) return;
    setPendingSite(domain);
    try {
      const result = await parentalControlService.removeBlockedSite(
        selectedMember.userId,
        selectedDevice.deviceId,
        domain
      );
      const currentSites = controls?.webFiltering?.blockedSites || [];
      const fallbackSites = currentSites.filter(site => normalizeDomain(site) !== domain);
      const blockedSites = getBlockedSites(result, fallbackSites);
      setControls(prev => ({
        ...prev,
        webFiltering: { ...prev.webFiltering, blockedSites },
      }));
      showToast('Website removed');
    } catch {
      showToast('Failed to remove website', 'error');
    } finally {
      setPendingSite(null);
    }
  };


  return {
    members,
    selectedMember,
    setSelectedMember,
    selectedDevice,
    setSelectedDevice,
    controls,
    setControls,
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
    fetchMembers,
    fetchControls,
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
    showToast,
  };
}
