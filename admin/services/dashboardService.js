
import { adminApiRequest, buildQuery } from "./adminApiClient";

function payloadOf(response, key) {
  return response?.[key] || response?.data?.[key] || response?.data || response || {};
}

export const dashboardService = {
  async getStats() {

    const response = await adminApiRequest("/admin/dashboard/stats");
    return payloadOf(response, "stats");
  },

  async getTrends(params = {}) {

    const query = buildQuery(params, ["period", "startDate", "endDate"]);
    const response = await adminApiRequest(`/admin/dashboard/trends${query}`);
    return payloadOf(response, "trends");
  },

  async getRecentUsers() {

    const response = await adminApiRequest("/admin/dashboard/recent-users");
    const payload = payloadOf(response, "recentUsers");
    if (Array.isArray(payload)) {
      return { users: payload, total: payload.length };
    }

    const users = payload?.users || payload?.items || payload?.recentUsers || [];
    return {
      ...payload,
      users: Array.isArray(users) ? users : [],
      total: payload?.total ?? payload?.totalCount ?? (Array.isArray(users) ? users.length : 0),
    };
  },

  getLegacyDashboard() {
    return adminApiRequest("/admin-dashboard");
  },
};
