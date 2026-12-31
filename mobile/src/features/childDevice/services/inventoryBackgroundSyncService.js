import { isRunningInExpoGo } from 'expo';
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import NativeParentalControls from '../../../../modules/sentinelr-parental-controls';
import { storageService } from '../../../services/storageService';
import {
  getInstalledAppsSyncErrorDetails,
  syncInstalledAppsWithRetry,
} from './installedAppsSyncService';

export const INSTALLED_APPS_BACKGROUND_TASK =
  'sentinelr-installed-apps-background-sync';

if (!TaskManager.isTaskDefined(INSTALLED_APPS_BACKGROUND_TASK)) {
  TaskManager.defineTask(INSTALLED_APPS_BACKGROUND_TASK, async () => {
    if (Platform.OS !== 'android') {
      return BackgroundTask.BackgroundTaskResult.Success;
    }

    try {
      const isPaired = await storageService.isPaired();
      if (!isPaired) {
        NativeParentalControls.clearInstalledAppsInventoryDirty();
        return BackgroundTask.BackgroundTaskResult.Success;
      }

      await syncInstalledAppsWithRetry();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch (error) {
      console.warn(
        '[InstalledAppsBackgroundSync] Inventory upload failed',
        getInstalledAppsSyncErrorDetails(error),
      );
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export async function registerInstalledAppsBackgroundTask() {
  if (Platform.OS !== 'android' || isRunningInExpoGo()) return false;
  if (!(await TaskManager.isAvailableAsync())) return false;

  await BackgroundTask.registerTaskAsync(INSTALLED_APPS_BACKGROUND_TASK, {
    minimumInterval: 1440,
  });
  return true;
}

export async function unregisterInstalledAppsBackgroundTask() {
  if (Platform.OS !== 'android' || isRunningInExpoGo()) return false;
  if (!(await TaskManager.isAvailableAsync())) return false;

  await BackgroundTask.unregisterTaskAsync(INSTALLED_APPS_BACKGROUND_TASK);
  return true;
}

export function clearInstalledAppsInventoryDirty() {
  if (
    Platform.OS !== 'android' ||
    !NativeParentalControls.isNativeModuleAvailable()
  ) {
    return false;
  }

  return NativeParentalControls.clearInstalledAppsInventoryDirty();
}
