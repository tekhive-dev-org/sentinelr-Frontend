
import {
  adminApiRequest,
  buildQuery,
  encodePathSegment,
} from "./adminApiClient";


function getUserStatus(params) {
  if (params.status) return params.status;
  if (String(params.blocked) === "true") return "blocked";
  if (String(params.verified) === "true") return "verified";
  if (String(params.verified) === "false") return "unverified";
  return undefined;
}

export const adminUsersService = {
  async getUsers(params = {}) {
    const query = buildQuery(
      { ...params, status: getUserStatus(params) },
      ["page", "limit", "search", "role", "status"],
    );
    return adminApiRequest(`/admin/users${query}`);
  },

  getUserCounts() {
    return adminApiRequest("/admin/users/counts");
  },

  async getUserDetail(userId) {
    const response = await adminApiRequest(`/admin/users/${encodePathSegment(userId, "User ID")}`);
    return response?.user || response?.data?.user || response?.data || response;
  },

  blockUser(userId, reason) {
    return adminApiRequest(`/admin/users/${encodePathSegment(userId, "User ID")}/block`, {
      method: "PATCH",
      body: JSON.stringify({ action: "block", reason: String(reason || "") }),
    });
  },

  unblockUser(userId, reason) {
    return adminApiRequest(`/admin/users/${encodePathSegment(userId, "User ID")}/block`, {
      method: "PATCH",
      body: JSON.stringify({ action: "unblock", reason: String(reason || "") }),
    });
  },

  verifyUser(userId) {
    return adminApiRequest(`/admin/users/${encodePathSegment(userId, "User ID")}/verify`, {
      method: "PATCH",
      body: JSON.stringify({ verified: true }),
    });
  },

  rejectUser(userId, reason) {
    return adminApiRequest(`/admin/users/${encodePathSegment(userId, "User ID")}/verify`, {
      method: "PATCH",
      body: JSON.stringify({ verified: false, reason: String(reason || "") }),
    });
  },

  suspendUser(userId, settings = {}) {
    return adminApiRequest(`/admin/users/${encodePathSegment(userId, "User ID")}/suspend`, {
      method: "PATCH",
      body: JSON.stringify(settings),
    });
  },

  restoreUser(userId) {
    return adminApiRequest(`/admin/users/${encodePathSegment(userId, "User ID")}/restore`, {
      method: "PATCH",
      body: JSON.stringify({}),
    });
  },

  deleteUser(userId) {
    return adminApiRequest(`/admin/users/${encodePathSegment(userId, "User ID")}/delete`, {
      method: "DELETE",
    });
  },

  getVerifiedUsers() {
    return adminApiRequest("/admin/verified");
  },

  getBlockedUsers() {
    return adminApiRequest("/admin/blocked");
  },

  getAllUsers() {
    return adminApiRequest("/admin/all");
  },

  legacyBlockUser(userId, action, reason) {
    return adminApiRequest(`/admin/${encodePathSegment(userId, "User ID")}/block`, {
      method: "PATCH",
      body: JSON.stringify({ action, reason: String(reason || "") }),
    });
  },

  restoreDeletedAccount(userId) {
    return adminApiRequest(`/admin/${encodePathSegment(userId, "User ID")}/restore`, {
      method: "PUT",
      body: JSON.stringify({}),
    });
  },
};
