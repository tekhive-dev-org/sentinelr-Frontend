let nativeModule = null;

try {
  const { requireNativeModule } = require('expo-modules-core');
  nativeModule = requireNativeModule('SentinelrParentalControls');
} catch {
  nativeModule = null;
}

export function isNativeModuleAvailable() {
  return !!nativeModule;
}

export function isInstalledAppsInventoryAvailable() {
  return (
    typeof nativeModule?.getInstalledApps === 'function' &&
    typeof nativeModule?.isInstalledAppsInventoryDirty === 'function' &&
    typeof nativeModule?.clearInstalledAppsInventoryDirty === 'function'
  );
}

function createInventoryUnavailableError() {
  const error = new Error(
    'Installed-app inventory is unavailable in this native build. Install a newly built Android app.',
  );
  error.code = 'INSTALLED_APPS_NATIVE_BUILD_REQUIRED';
  return error;
}

// ─── Android: Accessibility Service ──────────────────────────────────────────

export function isAccessibilityServiceEnabled() {
  return nativeModule?.isAccessibilityServiceEnabled?.() ?? false;
}

export function openAccessibilitySettings() {
  return nativeModule?.openAccessibilitySettings?.() ?? false;
}

export async function getInstalledApps() {
  if (!isInstalledAppsInventoryAvailable()) {
    throw createInventoryUnavailableError();
  }

  const apps = await nativeModule.getInstalledApps();
  return Array.isArray(apps) ? apps : [];
}

export function isInstalledAppsInventoryDirty() {
  return nativeModule?.isInstalledAppsInventoryDirty?.() ?? false;
}

export function consumeInstalledAppsInventoryDirty() {
  return nativeModule?.consumeInstalledAppsInventoryDirty?.() ?? false;
}

export function clearInstalledAppsInventoryDirty() {
  return nativeModule?.clearInstalledAppsInventoryDirty?.() ?? false;
}

// ─── iOS: Family Controls ────────────────────────────────────────────────────

export function isFamilyControlsAuthorized() {
  return nativeModule?.isFamilyControlsAuthorized?.() ?? false;
}

export function requestFamilyControlsAuthorization() {
  return nativeModule?.requestFamilyControlsAuthorization?.();
}

export function openFamilyControlsSettings() {
  return nativeModule?.openFamilyControlsSettings?.();
}

// ─── Cross-platform: Apply / Clear / State ───────────────────────────────────

export function applyControls(payload) {
  return nativeModule?.applyControls?.(payload) ?? false;
}

export function clearControls() {
  return nativeModule?.clearControls?.() ?? false;
}

export function getEnforcementState() {
  return nativeModule?.getEnforcementState?.() ?? {
    // Fallback includes both Android and iOS keys
    accessibilityEnabled: false,
    familyControlsAuthorized: false,
    monitoringEnabled: false,
    quickPauseEnabled: false,
    bedtimeActive: false,
    screenTimeExpired: false,
    blockedPackagesCount: 0,
    syncedAt: 0,
  };
}

export default {
  isNativeModuleAvailable,
  isInstalledAppsInventoryAvailable,
  // Android
  isAccessibilityServiceEnabled,
  openAccessibilitySettings,
  getInstalledApps,
  isInstalledAppsInventoryDirty,
  consumeInstalledAppsInventoryDirty,
  clearInstalledAppsInventoryDirty,
  // iOS
  isFamilyControlsAuthorized,
  requestFamilyControlsAuthorization,
  openFamilyControlsSettings,
  // Cross-platform
  applyControls,
  clearControls,
  getEnforcementState,
};
