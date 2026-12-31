import { API_BASE_URL, ENDPOINTS } from "../utils/constants";
import { storageService } from "./storageService";

/**
 * API service for backend communication
 */

// Global callback invoked on 401/404 auth failures
let authFailureCallback = null;
const API_REQUEST_TIMEOUT_MS = 20000;

function requireApiBaseUrl() {
  if (!API_BASE_URL) {
    throw new Error(
      "Missing mobile API base URL. Set API_BASE_URL for Expo (app.config.js extra.apiBaseUrl).",
    );
  }
  return API_BASE_URL;
}

function buildDeviceAuthHeaders(token, useRawAuthorization = false, context = {}) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = useRawAuthorization ? token : `Bearer ${token}`;
    headers["x-device-token"] = token;
    headers["x-access-token"] = token;
  }

  if (context.userId) {
    headers["x-device-user-id"] = String(context.userId);
  }

  if (context.deviceId) {
    headers["x-device-id"] = String(context.deviceId);
  }

  return headers;
}

async function parseResponseBody(response) {
  if (response.status === 204) return {};

  const text = await response.text().catch(() => "");
  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return { rawBody: text };
  }
}

function createApiError(response, body) {
  const error = new Error(
    body?.message || body?.error || `API Error: ${response.status}`,
  );
  error.status = response.status;
  error.code = body?.code;
  error.body = body;
  return error;
}

async function childDeviceRequest(
  endpoint,
  {
    method = "GET",
    body,
    context = {},
    notifyAuthFailure = true,
  } = {},
) {
  const [token, storedDeviceId, storedDeviceUserId] = await Promise.all([
    storageService.getUploadToken(),
    storageService.getDeviceId(),
    storageService.getDeviceUserId(),
  ]);
  const path = ENDPOINTS[endpoint] || endpoint;
  const url = `${requireApiBaseUrl()}${path}`;
  const authContext = {
    deviceId: context.deviceId || storedDeviceId,
    userId: context.userId || storedDeviceUserId,
  };
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT_MS);

  const send = (useRawAuthorization = false) =>
    fetch(url, {
      method,
      headers: buildDeviceAuthHeaders(
        token,
        useRawAuthorization,
        authContext,
      ),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: controller.signal,
    });

  try {
    let response = await send(false);

    // Preserve compatibility with backends that expect a raw device token in
    // Authorization while always keeping x-device-token present.
    if ((response.status === 401 || response.status === 403) && token) {
      response = await send(true);
    }

    const responseBody = await parseResponseBody(response);
    if (!response.ok) {
      const error = createApiError(response, responseBody);
      error.endpoint = path;
      if (notifyAuthFailure && response.status === 401 && authFailureCallback) {
        authFailureCallback(error);
      }
      throw error;
    }

    return responseBody;
  } catch (error) {
    if (error.name === "AbortError") {
      const timeoutError = new Error("API request timed out");
      timeoutError.code = "API_REQUEST_TIMEOUT";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Backward-compatible wrappers used by existing device APIs.
async function alertApiRequest(endpoint, data = {}) {
  return childDeviceRequest(endpoint, { method: "POST", body: data });
}

async function apiRequest(endpoint, data = {}) {
  return childDeviceRequest(endpoint, { method: "POST", body: data });
}

async function deviceGetRequest(endpoint, context = {}) {
  return childDeviceRequest(endpoint, { method: "GET", context });
}

export const apiService = {
  /**
   * Pair device with pairing code
   * @param {string} code - Pairing code (e.g., "UX5H-2RTM")
   * @returns {Promise<{ success: boolean, message: string, deviceToken: string }>}
   */
  async pairDevice(code) {
    const response = await fetch(`${API_BASE_URL}${ENDPOINTS.PAIR_DEVICE}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Pairing failed: ${response.status}`);
    }

    const data = await response.json();

    // Check for nested device object and various casing
    let deviceId = data.deviceId || data.device_id || data.id;
    if (!deviceId && data.device) {
      deviceId =
        data.device.id || data.device.deviceId || data.device.device_id;
    }

    // Attempt to extract deviceId from the JWT token
    // The backend returns the deviceId inside the deviceToken
    const token = data.deviceToken || data.device_token || data.upload_token || data.token;
    if (!deviceId && token) {
      try {
        // Simple JWT decode without external library
        // JWT structure: header.payload.signature
        const base64Url = token.split(".")[1];
        if (base64Url) {
          const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
          const jsonPayload = decodeURIComponent(
            atob(base64)
              .split("")
              .map(function (c) {
                return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
              })
              .join(""),
          );
          const payload = JSON.parse(jsonPayload);

          deviceId = payload.deviceId || payload.device_id || payload.id;
        }
      } catch (e) {
        console.error("[API] Failed to decode token:", e);
      }
    }

    const normalizedData = {
      ...data,
      deviceId: deviceId ? String(deviceId) : undefined,
      deviceToken: token,
    };

    // Extract userId directly from the response (returned as deviceUserId)
    const userId = data.deviceUserId || data.userId || data.user_id;

    // Store the device token and userId for future requests
    if (normalizedData.deviceToken) {
      await storageService.setUploadToken(normalizedData.deviceToken);
      await storageService.setIsPaired(true);
    }
    if (userId) {
      await storageService.setDeviceUserId(userId);
    }

    // console.log('[API] Device paired successfully:', {
    //   deviceId: normalizedData.deviceId,
    //   userId,
    //   hasToken: !!normalizedData.deviceToken,
    //   rawResponse: data,
    // });

    return normalizedData;
  },

  /**
   * Upload location ping
   * @param {object} location - { latitude, longitude, accuracy, timestamp }
   */
  async uploadPing(location) {
    return apiRequest("UPLOAD_PING", location);
  },

  /**
   * Send heartbeat with device status
   * @param {object} status - { batteryLevel, isCharging, deviceName, deviceModel, brand, osVersion, timestamp }
   */
  async sendHeartbeat(status) {
    return apiRequest("HEARTBEAT", status);
  },

  /**
   * Unpair this device from the backend.
   * Changes pairStatus to "Unpaired" — device stays visible on the web dashboard.
   * @param {string} deviceId - The device ID to unpair
   * @returns {Promise<{ success: boolean }>}
   */
  async unpairDevice(deviceId) {
    const token = await storageService.getUploadToken();
    const response = await fetch(`${API_BASE_URL}/device/${deviceId}/unpair`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ pairStatus: "Unpaired" }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Unpair failed: ${response.status}`);
    }

    return response.json();
  },

  /**
   * Remove this device from the dashboard (soft-delete).
   * The device record is NOT permanently deleted from the database.
   * @param {string} deviceId - The device ID to remove
   * @returns {Promise<{ success: boolean }>}
   */
  async removeDevice(deviceId) {
    const token = await storageService.getUploadToken();
    const response = await fetch(`${API_BASE_URL}/device/${deviceId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Remove failed: ${response.status}`);
    }

    return response.json();
  },

  /**
   * Trigger an SOS emergency alert.
   * Sends the device's current location to notify all family members.
   * @param {object} data - { latitude, longitude, message }
   * @returns {Promise<{
   *   success: boolean,
   *   message: string,
   *   alert: {
   *     id: number,
   *     type: string,
   *     status: string,
   *     priority: string,
   *     deviceId: number,
   *     userId: number,
   *     location: { latitude: number, longitude: number }
   *   }
   * }>}
   */
  async triggerSOS({ latitude, longitude, message = '' }) {
    const deviceId = await storageService.getDeviceId();
    const deviceUserId = await storageService.getDeviceUserId();

    if (!deviceUserId) {
      throw new Error('User ID not available. Please ensure the device is paired.');
    }

    const params = new URLSearchParams();
    if (deviceId) params.append('deviceId', deviceId);
    params.append('deviceUserId', deviceUserId);
    const url = `${API_BASE_URL}${ENDPOINTS.SOS_TRIGGER}?${params.toString()}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location: { latitude, longitude },
        message,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const error = new Error(
        errorBody.message || `API Error: ${response.status}`,
      );
      error.status = response.status;
      error.code = errorBody.code;
      throw error;
    }

    return response.json();
  },

  /**
   * Report an intruder attempt (wrong PIN capture, etc.).
   * @param {object} data - { attemptType, attemptCount, photo, timestamp }
   * @returns {Promise<{ success: boolean }>}
   */
  async reportIntruderAttempt(data) {
    return alertApiRequest("INTRUDER_REPORT", data);
  },

  /**
   * Fetch parental controls and, when supplied, recent activity for this device.
   * Supports the status routes used by deployed backend versions.
   * @returns {Promise<{ success: boolean, controls: object, activities?: Array }>}
   */
  async getMyParentalControls() {
    const [deviceId, userId] = await Promise.all([
      storageService.getDeviceId(),
      storageService.getDeviceUserId(),
    ]);
    const candidates = [
      { endpoint: "MY_DEVICE_STATUS" },
      { endpoint: "LEGACY_MY_PARENTAL_CONTROLS" },
    ];

    if (deviceId && userId) {
      candidates.push({
        endpoint: ENDPOINTS.DEVICE_STATUS
          .replace(":userId", encodeURIComponent(userId))
          .replace(":deviceId", encodeURIComponent(deviceId)),
        context: { deviceId, userId },
      });
    }

    const compatibilityStatuses = new Set([401, 403, 404]);
    const errors = [];

    for (const candidate of candidates) {
      try {
        const response = await childDeviceRequest(candidate.endpoint, {
          method: "GET",
          context: candidate.context,
          notifyAuthFailure: false,
        });
        const wrappedData =
          response?.data &&
          typeof response.data === "object" &&
          !Array.isArray(response.data)
            ? response.data
            : null;

        return wrappedData ? { ...response, ...wrappedData } : response;
      } catch (error) {
        errors.push(error);
        if (!compatibilityStatuses.has(error?.status)) {
          throw error;
        }
      }
    }

    const finalError =
      errors.find((error) => error?.status === 401) ||
      errors.find((error) => error?.status === 403) ||
      errors[errors.length - 1];

    if (!finalError) {
      const contextError = new Error("No parental-control status route is available");
      contextError.code = "DEVICE_CONTEXT_MISSING";
      throw contextError;
    }

    if (finalError.status === 401 && authFailureCallback) {
      authFailureCallback(finalError);
    }
    throw finalError;
  },

  /**
   * Fetch recent parental-control activity for this paired device.
   * Retained as a fallback for status responses that omit activities.
   * @returns {Promise<{ success: boolean, activities: Array }>}
   */
  async getMyParentalActivity() {
    return deviceGetRequest("MY_PARENTAL_ACTIVITY");
  },

  async uploadInstalledApps(apps) {
    return childDeviceRequest("INSTALLED_APPS", {
      method: "POST",
      body: { apps },
    });
  },

  async updatePushToken(pushToken) {
    return childDeviceRequest("PUSH_TOKEN", {
      method: "PATCH",
      body: { pushToken },
    });
  },

  /**
   * Register a callback that fires when a device API request gets a final 401.
   * Used by DeviceContext to verify whether re-pairing is necessary.
   */
  onAuthFailure(callback) {
    authFailureCallback = callback;
  },

  /**
   * Validate the stored device token by making a lightweight heartbeat call.
   * Returns true if the token is valid, false only if definitively expired/revoked (401/403).
   * Transient errors (429, 5xx, network) are treated as "still valid".
   */
  async validateToken() {
    const token = await storageService.getUploadToken();
    if (!token) return false;

    try {
      const url = `${requireApiBaseUrl()}${ENDPOINTS.HEARTBEAT}`;
      let response = await fetch(url, {
        method: "POST",
        headers: buildDeviceAuthHeaders(token, false),
        body: JSON.stringify({ timestamp: new Date().toISOString() }),
      });

      if (response.status === 401 || response.status === 403) {
        response = await fetch(url, {
          method: "POST",
          headers: buildDeviceAuthHeaders(token, true),
          body: JSON.stringify({ timestamp: new Date().toISOString() }),
        });
      }

      // Only treat 401/403 as definitively invalid
      if (response.status === 401 || response.status === 403) {
        return false;
      }

      // Everything else (200, 429, 5xx, etc.) — assume token is still valid
      return true;
    } catch {
      // Network error — don't invalidate token, assume still valid
      return true;
    }
  },
};
