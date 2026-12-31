import { useEffect, useMemo, useState } from 'react';

const DEFAULT_PAGE_SIZE = 10;
const MIN_PAGE_SIZE = 5;
const MAX_PAGE_SIZE = 100;

function toBlockedPackageSet(blockedApps) {
  if (!Array.isArray(blockedApps)) return new Set();
  return new Set(
    blockedApps
      .map(app => typeof app === 'string' ? app : app?.packageName)
      .filter(Boolean)
      .map(String)
  );
}

export function useInstalledAppsView(apps = [], blockedApps = []) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [appTypeFilter, setAppTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const blockedPackages = useMemo(
    () => toBlockedPackageSet(blockedApps),
    [blockedApps]
  );
  const categories = useMemo(
    () => [...new Set(apps.map(app => app.category || 'Uncategorized'))]
      .sort((left, right) => left.localeCompare(right)),
    [apps]
  );
  const filteredApps = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return apps
      .filter(app => {
        const packageName = String(app.packageName || '');
        const name = String(app.name || app.appName || packageName);
        const category = app.category || 'Uncategorized';
        const matchesQuery = !normalizedQuery ||
          name.toLowerCase().includes(normalizedQuery) ||
          packageName.toLowerCase().includes(normalizedQuery);
        const matchesStatus = statusFilter === 'all' || blockedPackages.has(packageName);
        const matchesCategory = categoryFilter === 'all' || category === categoryFilter;
        const matchesType = appTypeFilter === 'all' ||
          (appTypeFilter === 'system' ? app.isSystemApp : !app.isSystemApp);
        return matchesQuery && matchesStatus && matchesCategory && matchesType;
      })
      .sort((left, right) => {
        const leftBlocked = blockedPackages.has(String(left.packageName));
        const rightBlocked = blockedPackages.has(String(right.packageName));
        if (leftBlocked !== rightBlocked) return leftBlocked ? -1 : 1;
        return String(left.name || left.appName || left.packageName)
          .localeCompare(String(right.name || right.appName || right.packageName));
      });
  }, [apps, appTypeFilter, blockedPackages, categoryFilter, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredApps.length / pageSize));
  const visibleApps = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredApps.slice(start, start + pageSize);
  }, [filteredApps, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, categoryFilter, appTypeFilter, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const updatePageSize = (value) => {
    const parsedValue = Number(value);
    if (!Number.isFinite(parsedValue)) return;
    const nextPageSize = Math.min(
      MAX_PAGE_SIZE,
      Math.max(MIN_PAGE_SIZE, Math.floor(parsedValue))
    );
    setPageSize(nextPageSize);
  };

  return {
    query,
    setQuery,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    appTypeFilter,
    setAppTypeFilter,
    page,
    setPage,
    pageSize,
    updatePageSize,
    categories,
    visibleApps,
    filteredCount: filteredApps.length,
    blockedCount: apps.filter(app => blockedPackages.has(String(app.packageName))).length,
    totalPages,
  };
}
