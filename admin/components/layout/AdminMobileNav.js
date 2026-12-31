import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import MoreHorizOutlinedIcon from "@mui/icons-material/MoreHorizOutlined";
import CloseIcon from "@mui/icons-material/Close";
import { ADMIN_ROUTES } from "../../config/routes";
import useAuthorization from "../../hooks/useAuthorization";
import styles from "./AdminMobileNav.module.css";

export default function AdminMobileNav({ badges = {} }) {
  const { can } = useAuthorization();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const moreButtonRef = useRef(null);
  const drawerRef = useRef(null);
  const closeButtonRef = useRef(null);

  const groupedItems = useMemo(() => ADMIN_ROUTES.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.permission)),
  })).filter((group) => group.items.length > 0), [can]);

  const items = useMemo(() => groupedItems.flatMap((group) => group.items), [groupedItems]);
  const barItems = items.slice(0, 3);
  const isActive = useCallback((item) => item.exact ? router.pathname === item.path : router.pathname.startsWith(item.path), [router.pathname]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        moreButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = drawerRef.current?.querySelectorAll('a[href], button:not([disabled])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (items.length === 0) return null;

  return (
    <>
      <nav className={styles.bar} aria-label="Mobile navigation">
        {barItems.map((item) => {
          const Icon = item.icon;
          const count = Number(item.badgeKey ? badges[item.badgeKey] : 0) || 0;
          return (
            <Link key={item.id} href={item.path} className={`${styles.navButton} ${isActive(item) ? styles.navButtonActive : ""}`} aria-current={isActive(item) ? "page" : undefined}>
              <span className={styles.iconWrap}>
                <Icon className={styles.icon} aria-hidden="true" />
                {count > 0 ? <span className={styles.badge} aria-hidden="true">{count > 99 ? "99+" : count}</span> : null}
              </span>
              <span className={styles.label}>{item.label}</span>
            </Link>
          );
        })}
        {items.length > 3 ? (
          <button ref={moreButtonRef} type="button" className={styles.navButton} onClick={() => setIsOpen(true)} aria-expanded={isOpen} aria-controls="mobile-admin-navigation">
            <span className={styles.iconWrap}><MoreHorizOutlinedIcon className={styles.icon} /></span>
            <span className={styles.label}>More</span>
          </button>
        ) : null}
      </nav>

      {isOpen ? (
        <div className={styles.overlay}>
          <button type="button" className={styles.backdrop} onClick={() => setIsOpen(false)} aria-label="Close navigation" />
          <section ref={drawerRef} id="mobile-admin-navigation" className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby="mobile-navigation-title">
            <div className={styles.drawerHeader}>
              <h2 id="mobile-navigation-title" className={styles.drawerTitle}>Navigation</h2>
              <button ref={closeButtonRef} type="button" className={styles.closeButton} onClick={() => { setIsOpen(false); moreButtonRef.current?.focus(); }} aria-label="Close navigation">
                <CloseIcon />
              </button>
            </div>
            <div className={styles.drawerBody}>
              {groupedItems.map((group) => (
                <div key={group.group} className={styles.group}>
                  <h3 className={styles.groupTitle}>{group.group}</h3>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const count = Number(item.badgeKey ? badges[item.badgeKey] : 0) || 0;
                    return (
                      <Link key={item.id} href={item.path} className={`${styles.menuItem} ${isActive(item) ? styles.menuItemActive : ""}`} onClick={() => setIsOpen(false)} aria-current={isActive(item) ? "page" : undefined}>
                        <Icon className={styles.menuItemIcon} aria-hidden="true" />
                        <span className={styles.menuItemLabel}>{item.label}</span>
                        {count > 0 ? <span className={styles.menuItemBadge} aria-hidden="true">{count > 99 ? "99+" : count}</span> : null}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
