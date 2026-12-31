import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/router";
import { adminAuditService } from "../services/adminAuditService";
import { normalizeAuditEntry } from "../utils/auditAdapters";

const DEFAULT_LIMIT = 30;
const FILTER_KEYS = new Set(["adminId", "action", "startDate", "endDate"]);

function queryValue(value, fallback = "") {
  const firstValue = Array.isArray(value) ? value[0] : value;
  return typeof firstValue === "string" ? firstValue.trim() : fallback;
}

function positiveInteger(value, fallback) {
  const parsed = Number.parseInt(queryValue(value), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export default function useAudit() {
  const router = useRouter();
  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const requestIdRef = useRef(0);

  const page = positiveInteger(router.query.page, 1);
  const limit = positiveInteger(router.query.limit, DEFAULT_LIMIT);
  const adminId = queryValue(router.query.adminId);
  const action = queryValue(router.query.action);
  const startDate = queryValue(router.query.startDate);
  const endDate = queryValue(router.query.endDate);

  const fetchEntries = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);

    try {
      const params = { page, limit };
      if (adminId) params.adminId = adminId;
      if (action) params.action = action;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await adminAuditService.getEntries(params);
      if (requestId !== requestIdRef.current) return;
      const normalizedEntries = (response.entries || response.items || [])
        .map(normalizeAuditEntry)
        .filter(Boolean);
      setEntries(normalizedEntries);
      setTotal(response.total ?? normalizedEntries.length);
      setTotalPages(Math.max(1, response.totalPages ?? Math.ceil((response.total ?? normalizedEntries.length) / limit)));
      setStats(response.stats && typeof response.stats === "object" ? response.stats : null);
    } catch (requestError) {
      if (requestId !== requestIdRef.current) return;
      setError(requestError.message || "Failed to load audit entries.");
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }, [page, limit, adminId, action, startDate, endDate]);

  useEffect(() => {
    if (router.isReady) fetchEntries();
  }, [router.isReady, fetchEntries]);

  const updateQuery = useCallback((updates) => {
    const nextQuery = { ...router.query, ...updates };
    Object.keys(nextQuery).forEach((key) => {
      if (nextQuery[key] == null || nextQuery[key] === "") delete nextQuery[key];
    });
    return router.push({ pathname: router.pathname, query: nextQuery }, undefined, { shallow: true });
  }, [router]);

  const setPage = useCallback((nextPage) => updateQuery({ page: nextPage }), [updateQuery]);
  const setFilter = useCallback((key, value) => {
    if (!FILTER_KEYS.has(key)) return Promise.resolve(false);
    return updateQuery({ [key]: queryValue(value), page: null });
  }, [updateQuery]);
  const setDateFilter = useCallback((nextStartDate, nextEndDate) => updateQuery({
    startDate: queryValue(nextStartDate),
    endDate: queryValue(nextEndDate),
    page: null,
  }), [updateQuery]);

  return {
    entries,
    total,
    totalPages,
    isLoading,
    error,
    page,
    adminId,
    action,
    startDate,
    endDate,
    stats,
    setPage,
    setFilter,
    setDateFilter,
    retry: fetchEntries,
  };
}
