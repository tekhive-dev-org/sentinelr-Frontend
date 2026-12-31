import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { AUTH_SESSION_EXPIRED_EVENT } from "../utils/apiErrors";
import { hasAdminClaim } from "../utils/authorization";
import {
  adminAuthService,
  getAuthenticatedUser,
  getAuthToken,
} from "../services/adminAuthService";

const AuthContext = createContext();
const ACCESS_DENIED_MESSAGE = "Only Admin and SuperAdmin accounts can access Sentinelr Admin.";

function clearStoredAuth() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("adminUser");
}

export const AuthProvider = ({ children }) => {
  const router = useRouter();
  const [adminUser, setAdminUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSessionVerified, setIsSessionVerified] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const hasInitialized = useRef(false);

  const rejectSession = useCallback((message) => {
    clearStoredAuth();
    setAdminUser(null);
    setIsSessionVerified(false);
    setSessionError(message);
  }, []);

  const fetchAdminSession = useCallback(async (token) => {
    if (!token) {
      rejectSession("No active session.");
      return { success: false, error: "No active session.", status: 401 };
    }

    try {
      const response = await adminAuthService.getSession(token);
      const user = getAuthenticatedUser(response);
      if (!hasAdminClaim(user)) {
        rejectSession(ACCESS_DENIED_MESSAGE);
        return { success: false, error: ACCESS_DENIED_MESSAGE, status: 403 };
      }

      localStorage.setItem("user", JSON.stringify(user));
      setAdminUser(user);
      setIsSessionVerified(true);
      setSessionError("");
      return { success: true, user };
    } catch (error) {
      const message = error.status === 403 ? ACCESS_DENIED_MESSAGE : error.message;
      rejectSession(message || "Unable to verify your admin session.");
      return { success: false, error: message, status: error.status };
    }
  }, [rejectSession]);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initialize = async () => {
      const token = localStorage.getItem("token");
      if (token) await fetchAdminSession(token);
      setIsLoading(false);
    };

    initialize();
  }, [fetchAdminSession]);

  useEffect(() => {
    const handleExpired = () => {
      rejectSession("Your session expired. Please sign in again.");
      router.replace("/login");
    };
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, handleExpired);
  }, [rejectSession, router]);

  const login = useCallback(async (email, password) => {
    setIsLoading(true);
    setIsSessionVerified(false);
    setSessionError("");
    try {
      const loginResponse = await adminAuthService.login(email, password);
      const token = getAuthToken(loginResponse);
      if (!token) throw new Error("The login response did not include an access token.");

      localStorage.setItem("token", token);
      const sessionResult = await fetchAdminSession(token);
      if (!sessionResult.success) return sessionResult;
      return { success: true, user: sessionResult.user };
    } catch (error) {
      const message = error.status === 403 ? ACCESS_DENIED_MESSAGE : error.message;
      rejectSession(message || "Login failed.");
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  }, [fetchAdminSession, rejectSession]);

  const logout = useCallback(() => {
    rejectSession("");
    router.replace("/login");
  }, [rejectSession, router]);

  const refreshSession = useCallback(async () => {
    const token = localStorage.getItem("token");
    return fetchAdminSession(token);
  }, [fetchAdminSession]);

  return (
    <AuthContext.Provider value={{
      adminUser,
      isLoading,
      isSessionVerified,
      sessionError,
      login,
      logout,
      refreshSession,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAdminAuth = () => useContext(AuthContext);
