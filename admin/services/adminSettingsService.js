import { adminApiRequest } from "./adminApiClient";

export const adminSettingsService = {
  toggleMaintenanceMode(enabled, reason) {
    return adminApiRequest("/admin/settings/maintenance", {
      method: "PATCH",
      body: JSON.stringify({
        enabled: Boolean(enabled),
        reason: String(reason || ""),
      }),
    });
  },
};
