import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { adminUsersService } from "../services/adminUsersService";
import { normalizeUser } from "../utils/userAdapters";

const normalizeFilter = (value) => (value && value !== "all" ? value : "");

export default function useUsers() {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const page = Math.max(1, parseInt(router.query.page, 10) || 1);
  const limit = Math.max(1, parseInt(router.query.limit, 10) || 20);
  const search = String(router.query.search || "");
  const role = normalizeFilter(router.query.role);
  const status = normalizeFilter(router.query.status);
  const filters = { role: role || "all", status: status || "all" };

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params = { page, limit };
      if (search) params.search = search;
      if (role) params.role = role;
      if (status) params.status = status;

      const response = await adminUsersService.getUsers(params);
      const normalized = (response.users || []).map(normalizeUser).filter(Boolean);

      setUsers(normalized);
      setTotalUsers(response.total ?? normalized.length);
      setTotalPages(response.totalPages ?? Math.ceil((response.total ?? normalized.length) / limit));
    } catch (requestError) {
      setError(requestError.message || "Failed to fetch users");
      setUsers([]);
      setTotalUsers(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, [limit, page, role, search, status]);

  const updateQuery = useCallback(
    (updates) => {
      const nextQuery = { ...router.query, ...updates };
      Object.keys(nextQuery).forEach((key) => {
        if (nextQuery[key] === "" || nextQuery[key] === "all" || nextQuery[key] == null) {
          delete nextQuery[key];
        }
      });

      router.push({ pathname: router.pathname, query: nextQuery }, undefined, { shallow: true });
    },
    [router],
  );

  const setPage = useCallback(
    (nextPage) => updateQuery({ page: nextPage > 1 ? String(nextPage) : undefined }),
    [updateQuery],
  );

  const setSearch = useCallback(
    (term) => updateQuery({ search: term || undefined, page: undefined }),
    [updateQuery],
  );

  const setFilter = useCallback(
    (key, value) => {
      if (key !== "role" && key !== "status") return;
      updateQuery({ [key]: normalizeFilter(value) || undefined, page: undefined });
    },
    [updateQuery],
  );

  useEffect(() => {
    if (router.isReady) fetchUsers();
  }, [fetchUsers, router.isReady]);

  return {
    users,
    totalUsers,
    totalPages,
    isLoading,
    error,
    page,
    search,
    filters,
    setPage,
    setSearch,
    setFilter,
    retry: fetchUsers,
  };
}
