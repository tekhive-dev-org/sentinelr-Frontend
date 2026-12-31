export const ADMIN_ROLES = Object.freeze({
  ADMIN: "admin",
  SUPER_ADMIN: "super_admin",
});

export const ADMIN_PERMISSIONS = Object.freeze({
  ADMIN_ACCESS: "admin.access",
  DASHBOARD_VIEW: "admin.dashboard.view",
  USERS_VIEW: "admin.users.view",
  USERS_MANAGE: "admin.users.manage",
  ALERTS_VIEW: "admin.alerts.view",
  ALERTS_MANAGE: "admin.alerts.manage",
  SUBSCRIPTIONS_VIEW: "admin.subscriptions.view",
  SUBSCRIPTIONS_MANAGE: "admin.subscriptions.manage",
  SETTINGS_VIEW: "admin.settings.view",
  SETTINGS_MANAGE: "admin.settings.manage",
  DEVICES_VIEW: "admin.devices.view",
  DEVICES_MANAGE: "admin.devices.manage",
  AUDIT_VIEW: "admin.audit.view",
});

const ALL_ADMIN_PERMISSIONS = Object.freeze(Object.values(ADMIN_PERMISSIONS));

export const ADMIN_ROLE_PERMISSIONS = Object.freeze({
  [ADMIN_ROLES.ADMIN]: ALL_ADMIN_PERMISSIONS,
  [ADMIN_ROLES.SUPER_ADMIN]: Object.freeze(["*"]),
});

export const ADMIN_DEFAULT_REDIRECT = "/dashboard";
export const LOGIN_ROUTE = "/login";
