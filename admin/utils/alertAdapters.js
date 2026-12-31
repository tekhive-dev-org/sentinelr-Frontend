function normalizeEnum(value) {
  if (value == null) return "";
  return String(value).trim().toLowerCase().replace(/[\s-]+/g, "_");
}

export function getSeverityLabel(severity) {
  return {
    critical: "Critical",
    high: "High",
    medium: "Medium",
    low: "Low",
  }[severity] || formatEnumLabel(severity);
}

export function getStatusLabel(status) {
  return {
    active: "Active",
    acknowledged: "Acknowledged",
    escalated: "Escalated",
    resolved: "Resolved",
    false_alarm: "False alarm",
  }[status] || formatEnumLabel(status);
}

export function getSourceLabel(source) {
  return {
    user: "User",
    device: "Device agent",
    geofence: "Geofence",
  }[source] || formatEnumLabel(source);
}

function formatEnumLabel(value) {
  if (!value) return "Unknown";
  return value.replace(/_/g, " ").replace(/^./, (character) => character.toUpperCase());
}

function getTypeLabel(type) {
  if (!type) return "Unknown";
  const normalized = normalizeEnum(type);
  if (normalized.includes("sos")) return "SOS";
  if (normalized.includes("intruder")) return "Intruder";
  if (normalized.includes("geofence")) return "Geofence";
  if (normalized.includes("screen")) return "Screen time";
  return formatEnumLabel(normalized);
}

export function normalizeAlert(raw) {
  if (!raw) return null;

  const severity = normalizeEnum(raw.severity ?? raw.priority);
  const status = normalizeEnum(raw.status);
  const source = normalizeEnum(raw.source);

  return {
    ...raw,
    id: raw.id ?? raw.alertId ?? null,
    incidentCode: raw.incidentCode ?? raw.code ?? null,
    type: normalizeEnum(raw.type),
    typeLabel: getTypeLabel(raw.type),
    severity,
    severityLabel: getSeverityLabel(severity),
    status,
    statusLabel: getStatusLabel(status),
    source,
    sourceLabel: getSourceLabel(source),
    userName: raw.userName ?? raw.user?.userName ?? raw.user?.name ?? null,
    userId: raw.userId ?? raw.user?.id ?? null,
    deviceName: raw.deviceName ?? raw.device?.deviceName ?? raw.device?.name ?? null,
    deviceId: raw.deviceId ?? raw.device?.id ?? null,
    locationLabel: raw.locationLabel ?? raw.location?.label ?? null,
    locationAvailable: Boolean(raw.locationLabel ?? raw.location?.label ?? raw.location?.latitude),
    assignedTo: raw.assignedTo ?? raw.assignee?.name ?? null,
    assigneeId: raw.assigneeId ?? raw.assignee?.id ?? null,
    contactState: normalizeEnum(raw.contactState),
    falseAlarm: raw.falseAlarm === true || status === "false_alarm",
    createdAt: raw.createdAt ?? null,
    acknowledgedAt: raw.acknowledgedAt ?? null,
    resolvedAt: raw.resolvedAt ?? null,
    raw,
  };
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

export function formatRelativeTime(value) {
  if (!value) return "—";
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return "—";
  const minutes = Math.floor((Date.now() - timestamp) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
