import { API_BASE_URL } from "../config/api";
import { ApiError, createApiError, handleAuthorizationResponse } from "../utils/apiErrors";

function getAuthToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export function encodePathSegment(value, label = "ID") {
  if (value === null || value === undefined || String(value).trim() === "") {
    throw new Error(`${label} is required.`);
  }
  return encodeURIComponent(String(value));
}

export function buildQuery(params = {}, allowedKeys = []) {
  const query = new URLSearchParams();
  allowedKeys.forEach(key => {
    const value = params[key];
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const value = query.toString();
  return value ? `?${value}` : "";
}

export function unwrapApiPayload(response) {
  if (
    response?.data &&
    typeof response.data === "object" &&
    !Array.isArray(response.data)
  ) {
    return { ...response, ...response.data };
  }
  return response;
}

export async function adminApiRequest(endpoint, options = {}) {
  if (!API_BASE_URL) {
    throw new ApiError("The admin API URL is not configured.", { status: 503 });
  }

  const token = getAuthToken();
  if (!token) {
    throw new ApiError("Your session has expired. Please sign in again.", { status: 401 });
  }

  const { headers: customHeaders, body, ...requestOptions } = options;
  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
    "x-access-token": token,
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(customHeaders || {}),
  };
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...requestOptions,
    headers,
    ...(body !== undefined ? { body } : {}),
  });

  if (!response.ok) {
    handleAuthorizationResponse(response, { endpoint });
    const data = await response.json().catch(() => ({}));
    throw createApiError(response, data, `Request to ${endpoint} failed`);
  }

  if (response.status === 204) return { success: true };
  const contentType = response.headers.get("content-type") || "";
  const responseText = await response.text();
  if (!responseText) return { success: true };
  if (!contentType.includes("application/json")) {
    return { success: true, data: responseText };
  }

  try {
    return unwrapApiPayload(JSON.parse(responseText));
  } catch {
    return { success: true, data: responseText };
  }
}
