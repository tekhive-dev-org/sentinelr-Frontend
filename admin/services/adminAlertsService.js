import {
  adminApiRequest,
  encodePathSegment,
} from "./adminApiClient";

function alertPath(alertId, action = "") {
  const base = `/admin/alerts/${encodePathSegment(alertId, "Alert ID")}`;
  return action ? `${base}/${action}` : base;
}

export const adminAlertsService = {
  getAlerts() {
    return adminApiRequest("/admin/alerts");
  },

  getAlertDetail(alertId) {
    return adminApiRequest(alertPath(alertId));
  },

  resolveAlert(alertId, resolution) {
    return adminApiRequest(alertPath(alertId, "resolve"), {
      method: "PATCH",
      body: JSON.stringify({ resolution, status: "resolved" }),
    });
  },

  assignAlert(alertId, adminId) {
    if (!adminId) throw new Error("The current administrator ID is unavailable.");
    return adminApiRequest(alertPath(alertId, "assign"), {
      method: "PATCH",
      body: JSON.stringify({ adminId: String(adminId) }),
    });
  },

  escalateAlert(alertId, reason) {
    return adminApiRequest(alertPath(alertId, "escalate"), {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    });
  },

  reopenAlert(alertId, reason) {
    return adminApiRequest(alertPath(alertId, "reopen"), {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    });
  },

  markFalseAlarm(alertId, reason) {
    return adminApiRequest(alertPath(alertId, "false-alarm"), {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    });
  },

  updateContactState(alertId, contactState) {
    return adminApiRequest(alertPath(alertId, "notes"), {
      method: "PATCH",
      body: JSON.stringify({ contactState }),
    });
  },

  recordContactState(alertId, contactState) {
    return this.updateContactState(alertId, contactState);
  },
};
