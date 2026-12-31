const STATUS_LABELS = Object.freeze({
  active: "Active",
  trialing: "Trialing",
  past_due: "Past due",
  cancelled: "Cancelled",
  expired: "Expired",
  paused: "Paused",
});

const STATUS_ALIASES = Object.freeze({
  trial: "trialing",
  pastdue: "past_due",
  "past-due": "past_due",
  canceled: "cancelled",
});

export const SUBSCRIPTION_STATUS_OPTIONS = Object.freeze([
  { value: "active", label: "Active" },
  { value: "trialing", label: "Trialing" },
  { value: "past_due", label: "Past due" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
]);

export const BILLING_CYCLE_OPTIONS = Object.freeze([
  { value: "monthly", label: "Monthly" },
  { value: "annual", label: "Annual" },
]);

export function normalizeStatus(status) {
  if (!status) return "unknown";
  const key = String(status).trim().toLowerCase().replace(/\s+/g, "_");
  return STATUS_ALIASES[key] || key;
}

export function getStatusLabel(status) {
  const normalized = normalizeStatus(status);
  return STATUS_LABELS[normalized] || String(status || "Unknown");
}

export function getStatusType(status) {
  const normalized = normalizeStatus(status);
  if (normalized === "past_due") return "pastDue";
  return STATUS_LABELS[normalized] ? normalized : "unknown";
}

export function normalizeSubscription(raw) {
  if (!raw) return null;

  const user = raw.user || raw.subscriber || {};
  const plan = raw.plan || {};
  const status = normalizeStatus(raw.status);
  const currentPeriodEnd = raw.currentPeriodEnd || raw.renewalDate || raw.renewsAt || null;
  const startedAt = raw.startedAt || raw.startedOn || raw.createdAt || null;
  const trialEndsAt = raw.trialEndsAt || raw.trialEndsOn || null;

  return {
    ...raw,
    id: raw.id || raw.subscriptionId,
    userId: raw.userId || raw.subscriberId || user.id || null,
    subscriberId: raw.userId || raw.subscriberId || user.id || null,
    userName: raw.userName || raw.subscriberName || user.userName || user.name || "Unknown subscriber",
    subscriberName: raw.userName || raw.subscriberName || user.userName || user.name || "Unknown subscriber",
    email: raw.email || user.email || "",
    planId: raw.planId || plan.id || null,
    planName: raw.planName || plan.name || "Unknown plan",
    status,
    statusLabel: getStatusLabel(status),
    billingCycle: raw.billingCycle || raw.billingPeriod || null,
    billingPeriod: raw.billingCycle || raw.billingPeriod || null,
    currency: raw.currency || "USD",
    amount: raw.amount ?? null,
    startedAt,
    startedOn: startedAt,
    currentPeriodStart: raw.currentPeriodStart || null,
    currentPeriodEnd,
    renewalDate: currentPeriodEnd,
    trialEndsAt,
    trialEndsOn: trialEndsAt,
    cancelledAt: raw.cancelledAt || null,
    provider: raw.provider || raw.paymentProvider || null,
    providerReference: maskProviderRef(raw.providerReference || raw.paymentMethodId),
    deviceLimit: raw.deviceLimit ?? null,
    memberLimit: raw.memberLimit ?? null,
  };
}

export function normalizeSubscriptionCollection(response) {
  const items = response?.subscriptions || response?.items || response?.results || [];
  return Array.isArray(items) ? items.map(normalizeSubscription).filter(Boolean) : [];
}

const STAT_DEFINITIONS = Object.freeze([
  { keys: ["total", "totalSubscriptions"], label: "Total" },
  { keys: ["active", "activeSubscriptions"], label: "Active" },
  { keys: ["trialing", "trials", "trialSubscriptions"], label: "Trialing" },
  { keys: ["pastDue", "past_due", "pastDueSubscriptions"], label: "Past due" },
  { keys: ["cancelled", "cancelledSubscriptions"], label: "Cancelled" },
  { keys: ["expired", "expiredSubscriptions"], label: "Expired" },
]);

export function normalizeSubscriptionStats(response) {
  const source = response?.stats && typeof response.stats === "object" ? response.stats : response;
  if (!source || typeof source !== "object") return [];

  return STAT_DEFINITIONS.flatMap(({ keys, label }) => {
    const key = keys.find((candidate) => Object.prototype.hasOwnProperty.call(source, candidate));
    if (!key || typeof source[key] !== "number") return [];
    return [{ key, label, value: source[key] }];
  });
}

function maskProviderRef(ref) {
  if (!ref) return null;
  const value = String(ref);
  if (value.length <= 8) return value;
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatCurrency(amount, currency = "USD") {
  if (amount === null || amount === undefined) return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: String(currency).toUpperCase(),
    }).format(Number(amount));
  } catch {
    return `${currency} ${amount}`;
  }
}
