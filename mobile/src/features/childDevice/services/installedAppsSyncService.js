import { Platform } from 'react-native';
import NativeParentalControls from '../../../../modules/sentinelr-parental-controls';
import { apiService } from '../../../services/api';
import { storageService } from '../../../services/storageService';

const DEFAULT_RETRY_ATTEMPTS = 3;
const DEFAULT_RETRY_DELAY_MS = 1500;

function normalizeApps(apps) {
  if (!Array.isArray(apps)) return [];

  const byPackageName = new Map();
  apps.forEach((app) => {
    const packageName = String(app?.packageName || '').trim();
    if (!packageName) return;

    byPackageName.set(packageName, {
      packageName,
      appName: String(app?.appName || packageName).trim() || packageName,
      category: String(app?.category || 'Other').trim() || 'Other',
      isSystemApp: !!app?.isSystemApp,
    });
  });

  return [...byPackageName.values()].sort((left, right) =>
    left.packageName.localeCompare(right.packageName),
  );
}

function createInventoryFingerprint(apps) {
  const serialized = JSON.stringify(apps);
  let hash = 2166136261;

  for (let index = 0; index < serialized.length; index += 1) {
    hash ^= serialized.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return `${apps.length}:${(hash >>> 0).toString(16)}`;
}

function isRetryableSyncError(error) {
  if (error?.code === 'INSTALLED_APPS_NATIVE_BUILD_REQUIRED') return false;
  if (error?.status === 401 || error?.status === 403 || error?.status === 404) {
    return false;
  }
  if (error?.status >= 400 && error?.status < 500 && error?.status !== 408 && error?.status !== 429) {
    return false;
  }
  return true;
}

function wait(delayMs) {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

export function getInstalledAppsSyncErrorDetails(error) {
  return {
    message: error?.message || 'Unknown installed-app sync error',
    code: error?.code || null,
    status: error?.status || null,
    endpoint: error?.endpoint || null,
  };
}

export async function syncInstalledApps() {
  if (Platform.OS !== 'android') return false;

  if (!NativeParentalControls.isInstalledAppsInventoryAvailable()) {
    const error = new Error(
      'Installed-app inventory requires a newer Android build.',
    );
    error.code = 'INSTALLED_APPS_NATIVE_BUILD_REQUIRED';
    throw error;
  }

  const isInventoryDirty =
    NativeParentalControls.isInstalledAppsInventoryDirty();
  const apps = normalizeApps(await NativeParentalControls.getInstalledApps());
  const fingerprint = createInventoryFingerprint(apps);
  const previousFingerprint =
    await storageService.getInstalledAppsFingerprint();

  if (!isInventoryDirty && fingerprint === previousFingerprint) return false;

  await apiService.uploadInstalledApps(apps);
  await storageService.setInstalledAppsFingerprint(fingerprint);
  NativeParentalControls.clearInstalledAppsInventoryDirty();
  return true;
}

export async function syncInstalledAppsWithRetry({
  maxAttempts = DEFAULT_RETRY_ATTEMPTS,
  initialDelayMs = DEFAULT_RETRY_DELAY_MS,
} = {}) {
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await syncInstalledApps();
    } catch (error) {
      lastError = error;
      if (attempt === maxAttempts || !isRetryableSyncError(error)) {
        throw error;
      }
      await wait(initialDelayMs * 2 ** (attempt - 1));
    }
  }

  throw lastError;
}
