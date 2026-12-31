import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { apiService } from '../../../services/api';
import { storageService } from '../../../services/storageService';
import {
  ensureAndroidNotificationChannel,
  loadNotificationsModule,
} from './notificationSyncService';

export { loadNotificationsModule } from './notificationSyncService';

export async function syncChangedNativePushToken(tokenResult) {
  if (Platform.OS !== 'android' || !(await storageService.isPaired())) {
    return false;
  }

  const pushToken =
    typeof tokenResult?.data === 'string' ? tokenResult.data.trim() : '';
  if (!pushToken) return false;

  const previousPushToken = await storageService.getRegisteredPushToken();
  if (pushToken === previousPushToken) return false;

  await apiService.updatePushToken(pushToken);
  await storageService.setRegisteredPushToken(pushToken);
  return true;
}

export async function syncNativePushToken() {
  if (Platform.OS !== 'android' || !Device.isDevice) return false;

  const Notifications = await loadNotificationsModule();
  if (!Notifications) return false;

  await ensureAndroidNotificationChannel(Notifications);
  const permission = await Notifications.getPermissionsAsync();
  if (permission.status !== 'granted') return false;

  const tokenResult = await Notifications.getDevicePushTokenAsync();
  return syncChangedNativePushToken(tokenResult);
}
