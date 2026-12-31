function normalizeText(value) {
  if (value == null) return "";
  return String(value).trim();
}

function normalizeEnum(value) {
  return normalizeText(value).toLowerCase().replace(/[\s-]+/g, "_");
}

function getActionLabel(action) {
  if (!action) return "Unknown action";
  return action
    .split(".")
    .map((part) => part.replace(/_/g, " "))
    .join(" · ")
    .replace(/(^|\s)\S/g, (character) => character.toUpperCase());
}

function getResourceLink(resource, id) {
  if (!id) return null;
  const map = {
    user: `/dashboard/users/${id}`,
    device: `/dashboard/devices/${id}`,
    alert: `/dashboard/alerts/${id}`,
    subscription: `/dashboard/subscriptions/${id}`,
  };
  return map[resource] || null;
}

function buildSummary(raw) {
  if (raw.summary) return String(raw.summary);
  const parts = [];
  if (raw.action) parts.push(getActionLabel(raw.action));
  if (raw.resourceId) parts.push(`#${raw.resourceId}`);
  if (raw.reason) parts.push(`— ${raw.reason}`);
  return parts.join(" ");
}

function maskIpAddress(ipAddress) {
  if (!ipAddress) return null;
  const parts = String(ipAddress).split(".");
  return parts.length === 4 ? `${parts[0]}.${parts[1]}.*.*` : String(ipAddress);
}

export function normalizeAuditEntry(raw) {
  if (!raw) return null;
  const action = normalizeText(raw.action);
  const resource = normalizeEnum(raw.resource ?? raw.resourceType);
  const outcome = normalizeEnum(raw.outcome);

  return {
    ...raw,
    id: raw.id ?? null,
    correlationId: raw.correlationId ?? raw.requestId ?? null,
    timestamp: raw.timestamp ?? raw.createdAt ?? null,
    actor: raw.actorName ?? raw.actor?.userName ?? raw.adminName ?? null,
    actorId: raw.actorId ?? raw.adminId ?? null,
    action,
    actionLabel: getActionLabel(action),
    resource,
    resourceId: raw.resourceId ?? null,
    resourceLink: getResourceLink(resource, raw.resourceId),
    outcome,
    outcomeLabel: outcome ? outcome.replace(/_/g, " ") : "Unknown",
    reason: raw.reason ?? null,
    summary: buildSummary(raw),
    before: raw.before ?? null,
    after: raw.after ?? null,
    ipAddress: raw.ipAddress ? maskIpAddress(raw.ipAddress) : null,
    deviceInfo: raw.deviceInfo ?? raw.userAgent ?? null,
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
    second: "2-digit",
  });
}

export const AUDIT_ACTIONS = [
  "user.block", "user.unblock", "user.verify", "user.suspend", "user.restore", "user.delete",
  "device.revoke", "device.unpair", "alert.acknowledge", "alert.resolve", "alert.escalate",
  "alert.reopen", "alert.assign", "subscription.change", "subscription.cancel",
  "subscription.reactivate", "content.publish", "content.archive", "role.assign", "role.revoke",
  "admin.invite", "admin.deactivate", "setting.update", "export.request", "login", "logout",
  "session.revoke",
];
