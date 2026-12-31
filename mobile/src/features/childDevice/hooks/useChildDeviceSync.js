import { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { useDevice } from '../../../context/DeviceContext';
import {
  clearInstalledAppsInventoryDirty,
  registerInstalledAppsBackgroundTask,
  unregisterInstalledAppsBackgroundTask,
} from '../services/inventoryBackgroundSyncService';
import {
  getInstalledAppsSyncErrorDetails,
  syncInstalledAppsWithRetry,
} from '../services/installedAppsSyncService';
import {
  ensureAndroidNotificationChannel,
  isSyncRulesNotification,
  loadNotificationsModule,
  registerParentalControlsNotificationTask,
  unregisterParentalControlsNotificationTask,
} from '../services/notificationSyncService';
import {
  syncChangedNativePushToken,
  syncNativePushToken,
} from '../services/pushTokenSyncService';

function logSyncFailure(operation, error) {
  const details = getInstalledAppsSyncErrorDetails(error);
  console.warn(`[ChildDeviceSync] ${operation} failed`, details);
}

export function useChildDeviceSync() {
  const { isLoading, isPaired, syncParentalControls } = useDevice();
  const registrationSyncRef = useRef(null);

  const syncDeviceRegistration = useCallback(() => {
    if (registrationSyncRef.current) return registrationSyncRef.current;

    const operations = [
      { name: 'installed-app inventory sync', request: syncInstalledAppsWithRetry() },
      { name: 'push-token sync', request: syncNativePushToken() },
    ];
    const request = Promise.allSettled(
      operations.map((operation) => operation.request),
    )
      .then((results) => {
        results.forEach((result, index) => {
          if (result.status === 'rejected') {
            logSyncFailure(operations[index].name, result.reason);
          }
        });
        return results;
      })
      .finally(() => {
        registrationSyncRef.current = null;
      });
    registrationSyncRef.current = request;
    return request;
  }, []);

  useEffect(() => {
    if (isLoading || !isPaired) return;

    syncDeviceRegistration();
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncDeviceRegistration();
      }
    });

    return () => subscription.remove();
  }, [isLoading, isPaired, syncDeviceRegistration]);

  useEffect(() => {
    if (isLoading) return;

    if (!isPaired) {
      Promise.allSettled([
        unregisterParentalControlsNotificationTask(),
        unregisterInstalledAppsBackgroundTask(),
      ]).finally(() => {
        clearInstalledAppsInventoryDirty();
      });
      return;
    }

    let isCancelled = false;
    let pushTokenSubscription;
    let receivedSubscription;
    let responseSubscription;

    const unregisterTasks = () =>
      Promise.allSettled([
        unregisterParentalControlsNotificationTask(),
        unregisterInstalledAppsBackgroundTask(),
      ]);

    const setupPairedSync = async () => {
      const registrationResults = await Promise.allSettled([
        registerParentalControlsNotificationTask(),
        registerInstalledAppsBackgroundTask(),
      ]);
      registrationResults.forEach((result, index) => {
        if (result.status === 'rejected') {
          logSyncFailure(
            index === 0 ? 'notification task registration' : 'inventory task registration',
            result.reason,
          );
        }
      });

      if (isCancelled) {
        await unregisterTasks();
        return;
      }

      const Notifications = await loadNotificationsModule();
      if (isCancelled || !Notifications) return;

      await ensureAndroidNotificationChannel(Notifications);
      if (isCancelled) return;

      if (Platform.OS === 'android') {
        pushTokenSubscription = Notifications.addPushTokenListener((token) => {
          syncChangedNativePushToken(token).catch(() => {});
        });
      }

      receivedSubscription = Notifications.addNotificationReceivedListener(
        (notification) => {
          if (isSyncRulesNotification(notification)) {
            syncParentalControls().catch(() => {});
          }
        },
      );
      responseSubscription =
        Notifications.addNotificationResponseReceivedListener((response) => {
          if (isSyncRulesNotification(response)) {
            syncParentalControls().catch(() => {});
          }
        });
    };

    setupPairedSync().catch((error) => {
      logSyncFailure('paired-device setup', error);
    });

    return () => {
      isCancelled = true;
      pushTokenSubscription?.remove();
      receivedSubscription?.remove();
      responseSubscription?.remove();
      unregisterTasks();
    };
  }, [isLoading, isPaired, syncParentalControls]);
}
