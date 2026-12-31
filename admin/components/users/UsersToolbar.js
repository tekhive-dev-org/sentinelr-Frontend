import { useCallback, useEffect, useRef, useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import styles from "./UsersToolbar.module.css";

const ROLE_OPTIONS = [
  { value: "all", label: "All roles" },
  { value: "parent", label: "Parent" },
  { value: "child", label: "Child" },
  { value: "guardian", label: "Guardian" },
  { value: "educator", label: "Educator" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "unverified", label: "Unverified" },
  { value: "blocked", label: "Blocked" },
  { value: "suspended", label: "Suspended" },
];

export default function UsersToolbar({ search, onSearchChange, filters, onFilterChange, totalUsers }) {
  const [localSearch, setLocalSearch] = useState(search);
  const debounceRef = useRef(null);

  useEffect(() => setLocalSearch(search), [search]);
  useEffect(() => () => clearTimeout(debounceRef.current), []);

  const handleSearchInput = useCallback(
    (event) => {
      const value = event.target.value;
      setLocalSearch(value);
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => onSearchChange(value), 300);
    },
    [onSearchChange],
  );

  const handleClearSearch = useCallback(() => {
    clearTimeout(debounceRef.current);
    setLocalSearch("");
    onSearchChange("");
  }, [onSearchChange]);

  return (
    <div className={styles.toolbar}>
      <div className={styles.topRow}>
        <div className={styles.searchWrap}>
          <SearchOutlinedIcon className={styles.searchIcon} aria-hidden="true" />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Search by name or email"
            value={localSearch}
            onChange={handleSearchInput}
            aria-label="Search users"
          />
          {localSearch ? (
            <button type="button" className={styles.clearBtn} onClick={handleClearSearch} aria-label="Clear search">
              <CloseIcon className={styles.clearIcon} />
            </button>
          ) : null}
        </div>
        <span className={styles.userCount} aria-live="polite">
          <strong>{totalUsers}</strong> user{totalUsers === 1 ? "" : "s"}
        </span>
      </div>

      <div className={styles.filters}>
        <select
          className={styles.filterSelect}
          value={filters.role}
          onChange={(event) => onFilterChange("role", event.target.value)}
          aria-label="Filter users by role"
        >
          {ROLE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <select
          className={styles.filterSelect}
          value={filters.status}
          onChange={(event) => onFilterChange("status", event.target.value)}
          aria-label="Filter users by status"
        >
          {STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
    </div>
  );
}
