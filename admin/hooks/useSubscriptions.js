import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { adminSubscriptionsService } from "../services/adminSubscriptionsService";
import { normalizeSubscriptionCollection } from "../utils/subscriptionAdapters";

const DEFAULT_LIMIT = 20;

function getQueryValue(value) {
  return Array.isArray(value) ? value[0] : value || "";
}

export default function useSubscriptions() {
  const router = useRouter();
  const [subscriptions, setSubscriptions] = useState([]);
  const [totalSubscriptions, setTotalSubscriptions] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const page = Math.max(Number.parseInt(getQueryValue(router.query.page), 10) || 1, 1);
  const limit = Math.max(Number.parseInt(getQueryValue(router.query.limit), 10) || DEFAULT_LIMIT, 1);
  const status = getQueryValue(router.query.status);
  const planId = getQueryValue(router.query.planId);

  const params = useMemo(() => ({ page, limit, status, planId }), [page, limit, status, planId]);

  const fetchSubscriptions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await adminSubscriptionsService.getSubscriptions(params);
      const normalized = normalizeSubscriptionCollection(response);
      const total = response?.total ?? response?.totalCount ?? normalized.length;
      setSubscriptions(normalized);
      setTotalSubscriptions(total);
      setTotalPages(response?.totalPages ?? Math.ceil(total / limit));
    } catch (requestError) {
      setError(requestError.message || "Failed to load subscriptions.");
      setSubscriptions([]);
      setTotalSubscriptions(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, [limit, params]);

  useEffect(() => {
    if (router.isReady) fetchSubscriptions();
  }, [router.isReady, fetchSubscriptions]);

  const updateQuery = useCallback((changes) => {
    const query = { ...router.query, ...changes };
    Object.keys(query).forEach((key) => {
      if (query[key] === undefined || query[key] === "") delete query[key];
    });
    return router.push({ pathname: router.pathname, query }, undefined, { shallow: true });
  }, [router]);

  const setPage = useCallback((nextPage) => updateQuery({ page: nextPage }), [updateQuery]);
  const setFilter = useCallback((key, value) => updateQuery({ [key]: value || undefined, page: undefined }), [updateQuery]);

  return {
    subscriptions,
    totalSubscriptions,
    totalPages,
    isLoading,
    error,
    page,
    status,
    planId,
    setPage,
    setFilter,
    retry: fetchSubscriptions,
  };
}
