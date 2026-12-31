import * as Application from 'expo-application';
import { Platform } from 'react-native';
import NativeParentalControls from '../../modules/sentinelr-parental-controls';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const CATEGORY_ALIASES = {
  social: 'social media',
  socialmedia: 'social media',
  game: 'gaming',
  gaming: 'gaming',
  entertainment: 'entertainment',
  productivity: 'productivity',
  education: 'education',
  other: 'other',
};

function normalizeCategory(value) {
  const normalized = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z]/g, '');
  return CATEGORY_ALIASES[normalized] || null;
}

function getPackageName(value) {
  if (typeof value === 'string') return value.trim();
  return String(value?.packageName || value?.package || '').trim();
}

function getEnabledBlockedCategories(controls) {
  const categories = Array.isArray(controls?.appBlocking?.categoryBlocked)
    ? controls.appBlocking.categoryBlocked
    : [];

  return new Set(
    categories
      .filter((entry) => {
        if (typeof entry === 'string') return true;
        return (
          entry?.enabled === true ||
          entry?.isBlocked === true ||
          entry?.blocked === true
        );
      })
      .map((entry) =>
        normalizeCategory(
          typeof entry === 'string'
            ? entry
            : entry?.category || entry?.name || entry?.value,
        ),
      )
      .filter(Boolean),
  );
}

async function blockedPackagesFromControls(controls) {
  if (!controls?.appBlocking?.enabled) return [];

  const explicit = Array.isArray(controls?.appBlocking?.blockedApps)
    ? controls.appBlocking.blockedApps.map(getPackageName)
    : [];
  const appOverrides = Array.isArray(controls?.appBlocking?.appOverrides)
    ? controls.appBlocking.appOverrides
    : [];
  const blockedOverrides = appOverrides
    .filter((item) => item?.isBlocked === true)
    .map(getPackageName);
  const allowedOverrides = new Set(
    appOverrides
      .filter((item) => item?.isBlocked === false)
      .map(getPackageName)
      .filter(Boolean),
  );
  const enabledCategories = getEnabledBlockedCategories(controls);
  let categoryPackages = [];

  if (Platform.OS === 'android' && enabledCategories.size > 0) {
    const installedApps = await NativeParentalControls.getInstalledApps();
    categoryPackages = installedApps
      .filter((app) => enabledCategories.has(normalizeCategory(app?.category)))
      .map(getPackageName);
  }

  const ownPackageName = String(
    Application.applicationId || 'com.techhive.sentinelr',
  ).toLowerCase();

  return [
    ...new Set(
      [...explicit, ...blockedOverrides, ...categoryPackages]
        .map((packageName) => packageName.trim())
        .filter(
          (packageName) =>
            packageName &&
            packageName.toLowerCase() !== ownPackageName &&
            !allowedOverrides.has(packageName),
        ),
    ),
  ];
}

function normalizeBlockedDomains(controls) {
  const webFiltering = controls?.webFiltering || {};
  const entries =
    webFiltering.blockedSites ?? webFiltering.blockedWebsites ?? [];
  if (!Array.isArray(entries)) return [];

  return [...new Set(
    entries
      .map((entry) => {
        const value = String(entry?.url || entry?.domain || entry || '').trim();
        if (!value) return null;
        try {
          const parsed = new URL(
            /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`,
          );
          return parsed.hostname.toLowerCase().replace(/\.$/, '');
        } catch {
          return null;
        }
      })
      .filter(Boolean),
  )];
}

async function toNativePayload(controls) {
  const webFiltering = controls?.webFiltering || {};

  return {
    monitoringEnabled: !!controls?.isMonitoring,
    quickPauseEnabled: false,
    bedtimeEnabled: false,
    bedtimeStart: null,
    bedtimeEnd: null,
    screenTimeExpired: false,
    appBlockingEnabled: !!controls?.appBlocking?.enabled,
    blockedPackages: await blockedPackagesFromControls(controls),
    webFilteringEnabled: !!webFiltering.enabled,
    blockedDomains: normalizeBlockedDomains(controls),
    syncedAt: Date.now(),
  };
}

// ─── Cross-platform: is native module available at all? ─────────────────────
// NOTE: iOS enforcement is disabled until Apple grants the Family Controls
// distribution entitlement (com.apple.developer.family-controls). The feature
// is hidden on iOS and all enforcement calls are no-ops there.

const IOS_ENFORCEMENT_ENABLED = false;

export function isNativeEnforcementAvailable() {
  if (Platform.OS === 'ios' && !IOS_ENFORCEMENT_ENABLED) return false;
  return NativeParentalControls.isNativeModuleAvailable();
}

// ─── Permission status ───────────────────────────────────────────────────────

export function isEnforcementPermissionGranted() {
  if (Platform.OS === 'android') {
    return NativeParentalControls.isAccessibilityServiceEnabled?.() ?? false;
  }
  if (Platform.OS === 'ios' && IOS_ENFORCEMENT_ENABLED) {
    return NativeParentalControls.isFamilyControlsAuthorized?.() ?? false;
  }
  return false;
}

// ─── Request permission ──────────────────────────────────────────────────────

export function requestEnforcementPermission() {
  if (Platform.OS === 'ios' && IOS_ENFORCEMENT_ENABLED) {
    NativeParentalControls.requestFamilyControlsAuthorization?.();
  }
  // Android: user must enable Accessibility Service manually via system settings.
  // The openEnforcementSettings() function directs them there.
}

export function openEnforcementSettings() {
  if (Platform.OS === 'android') {
    return NativeParentalControls.openAccessibilitySettings?.() ?? false;
  }
  if (Platform.OS === 'ios' && IOS_ENFORCEMENT_ENABLED) {
    NativeParentalControls.openFamilyControlsSettings?.();
    return true;
  }
  return false;
}

// ─── Apply / Clear controls ─────────────────────────────────────────────────

export async function applyNativeControls(controls) {
  if (!isNativeEnforcementAvailable()) return false;
  return NativeParentalControls.applyControls(await toNativePayload(controls));
}

export async function clearNativeControls() {
  if (!isNativeEnforcementAvailable()) return false;
  return NativeParentalControls.clearControls();
}

// ─── Get enforcement state ───────────────────────────────────────────────────

export function getNativeEnforcementState() {
  if (!isNativeEnforcementAvailable()) {
    return {
      monitoringEnabled: false,
      quickPauseEnabled: false,
      bedtimeActive: false,
      screenTimeExpired: false,
      blockedPackagesCount: 0,
      syncedAt: 0,
      ...(Platform.OS === 'android' ? { accessibilityEnabled: false } : {}),
      ...(Platform.OS === 'ios' ? { familyControlsAuthorized: false } : {}),
    };
  }
  return NativeParentalControls.getEnforcementState();
}

// ─── Backward-compatible Android aliases ─────────────────────────────────────

export const isAndroidParentalEnforcementAvailable = () =>
  Platform.OS === 'android' && isNativeEnforcementAvailable();

export const isAndroidAccessibilityEnabled = () =>
  Platform.OS === 'android' && isEnforcementPermissionGranted();

export const openAndroidAccessibilitySettings = () =>
  Platform.OS === 'android' ? openEnforcementSettings() : false;

export async function applyAndroidParentalControls(controls) {
  if (Platform.OS !== 'android') return false;
  return applyNativeControls(controls);
}

export async function clearAndroidParentalControls() {
  if (Platform.OS !== 'android') return false;
  return clearNativeControls();
}

export function getAndroidParentalEnforcementState() {
  if (Platform.OS !== 'android') {
    return {
      accessibilityEnabled: false,
      monitoringEnabled: false,
      quickPauseEnabled: false,
      bedtimeActive: false,
      screenTimeExpired: false,
      blockedPackagesCount: 0,
      syncedAt: 0,
    };
  }
  return getNativeEnforcementState();
}

