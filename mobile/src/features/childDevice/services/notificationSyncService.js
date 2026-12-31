import { isRunningInExpoGo } from 'expo';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { storageService } from '../../../services/storageService';
import { syncNativeParentalControlsFromApi } from './parentalControlsSyncService';

export const PARENTAL_CONTROLS_CHANNEL_ID = 'parental-controls';
export const PARENTAL_CONTROLS_NOTIFICATION_TASK =
  'sentinelr-parental-controls-notification-sync';

const BACKGROUND_NOTIFICATION_RESULTS = {
  NewData: 0,
  NoData: 1,
  Failed: 2,
};

export async function loadNotificationsModule() {
  if (isRunningInExpoGo()) return null;

  try {
    return await import('expo-notifications');
  } catch {
    return null;
  }
}

export async function ensureAndroidNotificationChannel(Notifications) {
  if (Platform.OS !== 'android' || !Notifications) return;

  await Notifications.setNotificationChannelAsync(
    PARENTAL_CONTROLS_CHANNEL_ID,
    {
      name: 'Parental controls',
      importance: Notifications.AndroidImportance.DEFAULT,
    },
  );
}

function parseJsonObject(value) {
  if (typeof value !== 'string') return null;

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function getPayloadCandidates(payload) {
  const candidates = [];
  const queue = [payload];
  const visited = new Set();

  while (queue.length > 0) {
    const candidate = queue.shift();
    if (!candidate) continue;

    if (typeof candidate === 'string') {
      const parsed = parseJsonObject(candidate);
      if (parsed) queue.push(parsed);
      continue;
    }

    if (typeof candidate !== 'object' || visited.has(candidate)) continue;
    visited.add(candidate);
    candidates.push(candidate);

    [
      candidate.data,
      candidate.dataString,
      candidate.notification,
      candidate.request,
      candidate.content,
      candidate.trigger,
      candidate.remoteMessage,
    ].forEach((nested) => {
      if (nested) queue.push(nested);
    });
  }

  return candidates;
}

export function isSyncRulesNotification(payload) {
  return getPayloadCandidates(payload).some(
    (candidate) => candidate.action === 'SYNC_RULES',
  );
}

async function getBackgroundNotificationResult(name) {
  const Notifications = await loadNotificationsModule();
  return (
    Notifications?.BackgroundNotificationTaskResult?.[name] ??
    BACKGROUND_NOTIFICATION_RESULTS[name]
  );
}

if (!TaskManager.isTaskDefined(PARENTAL_CONTROLS_NOTIFICATION_TASK)) {
  TaskManager.defineTask(
    PARENTAL_CONTROLS_NOTIFICATION_TASK,
    async ({ data, error }) => {
      if (error) return getBackgroundNotificationResult('Failed');
      if (!isSyncRulesNotification(data)) {
        return getBackgroundNotificationResult('NoData');
      }

      try {
        const isPaired = await storageService.isPaired();
        if (!isPaired) return getBackgroundNotificationResult('NoData');

        await syncNativeParentalControlsFromApi();
        return getBackgroundNotificationResult('NewData');
      } catch {
        return getBackgroundNotificationResult('Failed');
      }
    },
  );
}

export async function registerParentalControlsNotificationTask() {
  const Notifications = await loadNotificationsModule();
  if (!Notifications) return false;

  await ensureAndroidNotificationChannel(Notifications);
  await Notifications.registerTaskAsync(PARENTAL_CONTROLS_NOTIFICATION_TASK);
  return true;
}

export async function unregisterParentalControlsNotificationTask() {
  const Notifications = await loadNotificationsModule();
  if (!Notifications) return false;

  await Notifications.unregisterTaskAsync(PARENTAL_CONTROLS_NOTIFICATION_TASK);
  return true;
}
