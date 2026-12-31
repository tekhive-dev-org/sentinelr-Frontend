function firstNonEmpty(...values) {
  return values.find((value) => typeof value === "string" && value.trim())?.trim() || "";
}

function normalizeCollection(value, keys = []) {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  for (const key of keys) {
    if (Array.isArray(value[key])) return value[key];
  }
  return [];
}

export function getUserDisplayName(raw) {
  if (!raw) return "Unknown user";

  const nestedUser = raw.user && typeof raw.user === "object" ? raw.user : {};
  const profile = raw.profile && typeof raw.profile === "object"
    ? raw.profile
    : nestedUser.profile && typeof nestedUser.profile === "object"
      ? nestedUser.profile
      : {};
  const firstName = firstNonEmpty(raw.firstName, nestedUser.firstName, profile.firstName);
  const lastName = firstNonEmpty(raw.lastName, nestedUser.lastName, profile.lastName);
  const combinedName = [firstName, lastName].filter(Boolean).join(" ");

  return firstNonEmpty(
    raw.userName,
    raw.username,
    raw.name,
    raw.fullName,
    raw.displayName,
    nestedUser.userName,
    nestedUser.username,
    nestedUser.name,
    nestedUser.fullName,
    nestedUser.displayName,
    profile.name,
    profile.fullName,
    profile.displayName,
    combinedName,
  ) || "Unknown user";
}

export function normalizeUser(raw) {
  if (!raw) return null;

  const nestedUser = raw.user && typeof raw.user === "object" ? raw.user : {};
  const rawStatus = String(raw.status || nestedUser.status || "").toLowerCase();
  const isBlocked = Boolean(raw.blocked) || rawStatus === "blocked";
  const isVerified = Boolean(raw.verified ?? raw.isVerified);
  const isSuspended = Boolean(raw.suspended) || rawStatus === "suspended";
  const lastActive = raw.lastActive || raw.lastActiveAt || raw.updatedAt || null;
  const createdAt = raw.createdAt || null;

  return {
    ...raw,
    id: raw.id || raw._id || raw.userId || nestedUser.id || nestedUser._id,
    name: getUserDisplayName(raw),
    email: raw.email || nestedUser.email || "-",
    phone: raw.phone || raw.phoneNumber || nestedUser.phone || nestedUser.phoneNumber || "-",
    role: raw.role || raw.accountType || nestedUser.role || nestedUser.accountType || "Parent",
    verified: isVerified,
    blocked: isBlocked,
    suspended: isSuspended,
    status: isSuspended ? "Suspended" : isBlocked ? "Blocked" : isVerified ? "Active" : "Unverified",
    statusType: isSuspended ? "suspended" : isBlocked ? "blocked" : isVerified ? "active" : "unverified",
    createdAt,
    lastActive,
    sosIncidents: normalizeCollection(raw.sosIncidents ?? nestedUser.sosIncidents, ["incidents", "alerts", "items", "data"]),
    createdAtLabel: formatDate(createdAt),
    lastActiveLabel: formatDateTime(lastActive),
    raw,
  };
}

export function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).replace(/\//g, "-");
}

export function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getInitials(name) {
  if (!name || name === "Unknown" || name === "Unknown user") return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0]?.toUpperCase() || "?";
  return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
}

export const ACCOUNT_TYPES = ["Parent", "Child", "Guardian", "Educator"];
