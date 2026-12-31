import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/router";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import Tooltip from "@mui/material/Tooltip";
import { ADMIN_ROUTES } from "../../config/routes";
import useAuthorization from "../../hooks/useAuthorization";
import styles from "./AdminSidebar.module.css";

export default function AdminSidebar({ onToggle, isCompact = false, badges = {} }) {
  const router = useRouter();
  const { can } = useAuthorization();
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const routes = useMemo(
    () => ADMIN_ROUTES.map((group) => ({
      ...group,
      items: group.items.filter((item) => can(item.permission)),
    })).filter((group) => group.items.length > 0),
    [can],
  );

  const toggleGroup = useCallback((group) => {
    setCollapsedGroups((current) => ({ ...current, [group]: !current[group] }));
  }, []);

  return (
    <aside className={styles.sidebar} data-compact={isCompact} aria-label="Admin navigation">
      <div className={styles.header}>
        <Link href="/dashboard" className={styles.brandLink} aria-label="Sentinelr admin home">
          <Image
            src={isCompact ? "/favicon.png" : "/logo.png"}
            alt=""
            width={isCompact ? 32 : 140}
            height={isCompact ? 32 : 40}
            className={isCompact ? styles.faviconLogo : styles.sidebarLogo}
            priority
          />
        </Link>
      </div>

      <nav className={styles.nav}>
        {routes.map((group) => {
          const isCollapsed = Boolean(collapsedGroups[group.group]);
          return (
            <div key={group.group} className={styles.group}>
              {isCompact ? <div className={styles.compactDivider} role="separator" /> : (
                <button
                  type="button"
                  className={styles.groupHeader}
                  onClick={() => toggleGroup(group.group)}
                  aria-expanded={!isCollapsed}
                  aria-controls={`nav-group-${group.group}`}
                >
                  <span>{group.group}</span>
                  <KeyboardArrowDownIcon className={styles.groupChevron} data-expanded={!isCollapsed} />
                </button>
              )}

              <div id={`nav-group-${group.group}`} className={styles.collapse} data-collapsed={!isCompact && isCollapsed}>
                {group.items.map((item) => {
                  const isActive = item.exact ? router.pathname === item.path : router.pathname.startsWith(item.path);
                  const count = Number(item.badgeKey ? badges[item.badgeKey] : 0) || 0;
                  const Icon = item.icon;
                  const link = (
                    <Link
                      href={item.path}
                      className={styles.navItem}
                      data-active={isActive}
                      data-compact={isCompact}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <span className={styles.menuIcon}><Icon aria-hidden="true" /></span>
                      {!isCompact ? <span className={styles.navItemLabel}>{item.label}</span> : null}
                      {count > 0 ? <span className={styles.badge} aria-hidden="true">{count > 99 ? "99+" : count}</span> : null}
                    </Link>
                  );
                  return isCompact ? (
                    <Tooltip key={item.id} title={item.label} placement="right" arrow>{link}</Tooltip>
                  ) : <div key={item.id}>{link}</div>;
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <button type="button" className={styles.toggleBtn} onClick={onToggle} aria-label={isCompact ? "Expand navigation" : "Collapse navigation"}>
        {isCompact ? <ChevronRightIcon fontSize="small" /> : <ChevronLeftIcon fontSize="small" />}
        {!isCompact ? <span>Collapse navigation</span> : null}
      </button>
    </aside>
  );
}
