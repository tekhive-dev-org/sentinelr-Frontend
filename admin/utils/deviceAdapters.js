function firstValue(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

export function normalizeDevice(raw) {
  if (!raw) return null;

  const ownerCandidates = [
    raw.owner,
    raw.user,
    raw.assignedUser,
    raw.assignedTo,
    raw.member,
    raw.child,
    raw.deviceUser,
    raw.userDetails,
  ];
  const ownerSource = ownerCandidates.find((candidate) => candidate && typeof candidate === "object") || null;
  const ownerId = firstValue(
    raw.ownerId,
    raw.userId,
    raw.assignedUserId,
    raw.memberUserId,
    raw.childUserId,
    raw.deviceUserId,
    raw.pairedUserId,
    ownerSource?.id,
    ownerSource?._id,
    ownerSource?.userId,
  );
  const ownerName = firstValue(
    raw.ownerName,
    raw.userName,
    raw.assignedUserName,
    raw.memberUserName,
    raw.childUserName,
    ownerSource?.userName,
    ownerSource?.username,
    ownerSource?.name,
    ownerSource?.fullName,
  );
  const ownerEmail = firstValue(raw.ownerEmail, raw.userEmail, ownerSource?.email);
  const owner = ownerId || ownerName || ownerEmail
    ? {
        id: ownerId || null,
        name: ownerName || null,
        email: ownerEmail || null,
      }
    : null;
  const lastSeen = firstValue(
    raw.lastSeen,
    raw.lastSeenAt,
    raw.lastHeartbeatAt,
    raw.heartbeatAt,
  ) || null;
  const pairedAt = firstValue(raw.pairedAt, raw.pairedDate) || null;
  const explicitPresence = firstValue(
    raw.connectionStatus,
    raw.presenceStatus,
    raw.onlineStatus,
  );
  const booleanPresence = typeof raw.isOnline === "boolean"
    ? (raw.isOnline ? "online" : "offline")
    : typeof raw.online === "boolean"
      ? (raw.online ? "online" : "offline")
      : null;
  const rawPresenceStatus = firstValue(explicitPresence, booleanPresence) || null;
  const rawDeviceStatus = firstValue(raw.status, raw.deviceStatus) || null;

  return {
    ...raw,
    id: firstValue(raw.id, raw._id, raw.deviceId),
    deviceId: firstValue(raw.deviceId, raw.id, raw._id),
    name: firstValue(raw.name, raw.deviceName) || "Unnamed device",
    platform: normalizePlatform(firstValue(raw.platform, raw.os)),
    osVersion: firstValue(raw.osVersion, raw.os_version) || null,
    appVersion: firstValue(raw.appVersion, raw.app_version) || null,
    presenceStatus: normalizeStatus(rawPresenceStatus),
    presenceType: getStatusType(rawPresenceStatus),
    deviceStatus: normalizeStatus(rawDeviceStatus),
    deviceStatusType: getStatusType(rawDeviceStatus),
    pairingState: firstValue(raw.pairingState, raw.pairState, raw.pairStatus) || null,
    pairedAt,
    pairedDate: pairedAt,
    lastSeen,
    owner,
    ownerName: ownerName || null,
    ownerId: ownerId || null,
    batteryLevel: firstValue(raw.batteryLevel, raw.battery) ?? null,
    raw,
  };
}

function normalizePlatform(platform) {
  if (!platform) return null;
  const normalized = String(platform).toLowerCase();
  if (normalized.includes("android")) return "Android";
  if (normalized.includes("ios") || normalized.includes("iphone")) return "iOS";
  return String(platform);
}

function normalizeStatus(status) {
  if (!status) return null;
  const normalized = String(status).toLowerCase();
  if (normalized === "online") return "Online";
  if (normalized === "offline") return "Offline";
  if (normalized === "active") return "Active";
  if (normalized === "inactive") return "Inactive";
  if (normalized === "unpaired") return "Unpaired";
  if (normalized === "revoked") return "Revoked";
  if (normalized === "pending") return "Pending";
  return String(status);
}

function getStatusType(status) {
  const normalized = String(status || "").toLowerCase();
  if (["online", "offline", "active", "inactive", "revoked", "unpaired", "pending"].includes(normalized)) {
    return normalized;
  }
  return "unknown";
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).replace(/\//g, "-");
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
