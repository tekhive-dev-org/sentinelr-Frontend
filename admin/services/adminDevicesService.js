import {
  adminApiRequest,
  encodePathSegment,
} from "./adminApiClient";

function devicePath(deviceId, action = "") {
  const base = `/admin/devices/${encodePathSegment(deviceId, "Device ID")}`;
  return action ? `${base}/${action}` : base;
}

function payloadOf(response, key) {
  return response?.[key] || response?.data?.[key] || response?.data || response || {};
}

export const adminDevicesService = {
  async getDevices() {
    const response = await adminApiRequest("/admin/devices");
    if (Array.isArray(response)) return { devices: response, total: response.length };

    const payload = response?.data && typeof response.data === "object"
      ? { ...response, ...response.data }
      : response || {};
    const devices = Array.isArray(payload.devices)
      ? payload.devices
      : Array.isArray(payload.items)
        ? payload.items
        : [];

    return {
      ...payload,
      devices,
      total: payload.total ?? payload.totalCount ?? devices.length,
    };
  },

  async getDeviceStats() {
    const response = await adminApiRequest("/admin/devices/stats");
    return payloadOf(response, "stats");
  },

  async getDeviceDetail(deviceId) {
    const response = await adminApiRequest(devicePath(deviceId));
    return payloadOf(response, "device");
  },

  revokeDevice(deviceId, reason) {
    return adminApiRequest(devicePath(deviceId, "revoke"), {
      method: "PATCH",
      body: JSON.stringify({ reason: String(reason || "") }),
    });
  },

  unpairDevice(deviceId, reason) {
    return adminApiRequest(devicePath(deviceId, "unpair"), {
      method: "PATCH",
      body: JSON.stringify({ reason: String(reason || "") }),
    });
  },

  flagDevice(deviceId) {
    return adminApiRequest(devicePath(deviceId, "flag"), { method: "GET" });
  },
};
