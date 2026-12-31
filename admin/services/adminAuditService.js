import {
  adminApiRequest,
  buildQuery,
  encodePathSegment,
} from "./adminApiClient";

export const adminAuditService = {
  getEntries(params = {}) {
    const query = buildQuery(
      {
        ...params,
        startDate: params.startDate || params.dateFrom,
        endDate: params.endDate || params.dateTo,
        adminId: params.adminId || params.actor,
      },
      ["page", "limit", "startDate", "endDate", "action", "adminId"],
    );
    return adminApiRequest(`/admin/audit${query}`);
  },

  getEntry(entryId) {
    return adminApiRequest(`/admin/audit/${encodePathSegment(entryId, "Audit entry ID")}`);
  },

  async getStats() {
    const response = await this.getEntries({ page: 1, limit: 1 });
    return response.stats || {
      total: response.total ?? response.entries?.length ?? 0,
    };
  },
};
