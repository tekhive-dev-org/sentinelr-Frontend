import { API_BASE_URL } from "../config/api";

const AUTH_API = `${API_BASE_URL}/auth`;

function parseMessage(data, response) {
  if (data && typeof data === "object" && data.message) return data.message;
  if (typeof data === "string" && data.length < 200 && !data.includes("<html")) return data;
  if (response.status === 401) return "Invalid email or password.";
  if (response.status === 403) return "This account does not have admin access.";
  if (response.status === 429) return "Too many attempts. Please wait and try again.";
  return response.statusText || `Request failed with status ${response.status}`;
}

async function readResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) return response.json();
  return response.text();
}

async function request(url, options) {
  if (!API_BASE_URL) {
    throw Object.assign(new Error("The API URL is not configured."), { status: 503 });
  }
  const response = await fetch(url, options);
  const data = await readResponse(response);
  if (!response.ok) {
    throw Object.assign(new Error(parseMessage(data, response)), { status: response.status });
  }
  return data;
}

export function getAuthToken(response) {
  return response?.token || response?.accessToken || response?.data?.token || null;
}

export function getAuthenticatedUser(response) {
  const payload = response?.data && typeof response.data === "object"
    ? { ...response, ...response.data }
    : response || {};
  const user = payload.user || payload.loggedUser || payload;
  return {
    ...user,
    roles: payload.roles || payload.adminProfile?.roles || user.roles,
    permissions: payload.permissions || payload.adminProfile?.permissions || user.permissions,
    adminProfile: payload.adminProfile || user.adminProfile,
    session: payload.session || user.session,
  };
}

export const adminAuthService = {
  login(email, password) {
    return request(`${AUTH_API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  },

  async getSession(token) {
    const baseHeaders = {
      "Content-Type": "application/json",
      "x-access-token": token,
    };
    try {
      return await request(`${AUTH_API}/logged-in-user`, {
        method: "GET",
        headers: { ...baseHeaders, Authorization: `Bearer ${token}` },
      });
    } catch (error) {
      if (error.status !== 401) throw error;
      return request(`${AUTH_API}/logged-in-user`, {
        method: "GET",
        headers: { ...baseHeaders, Authorization: token },
      });
    }
  },
};
