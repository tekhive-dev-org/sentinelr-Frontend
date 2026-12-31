import { useCallback, useMemo, useState } from "react";
import { useAlertNotifications } from "../../context/AlertNotificationsContext";
import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";
import AdminMobileNav from "./AdminMobileNav";
import styles from "./AdminLayout.module.css";

const STORAGE_KEY = "admin_sidebar_compact";

function getInitialCompact() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(STORAGE_KEY) === "true";
}

export default function AdminLayout({ children }) {
  const [isCompact, setIsCompact] = useState(getInitialCompact);
  const { unreadCount } = useAlertNotifications();
  const badges = useMemo(() => ({ unreadAlerts: unreadCount }), [unreadCount]);

  const handleToggleCompact = useCallback(() => {
    setIsCompact((current) => {
      const next = !current;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  return (
    <div className={styles.layout} data-compact={isCompact}>
      <div className={styles.sidebar}>
        <AdminSidebar
          isCompact={isCompact}
          onToggle={handleToggleCompact}
          badges={badges}
        />
      </div>

      <div className={styles.mainArea}>
        <AdminHeader
          isSidebarCompact={isCompact}
          onSidebarCompactToggle={handleToggleCompact}
          badges={badges}
        />
        <main className={styles.content}>{children}</main>
      </div>

      <AdminMobileNav badges={badges} />
    </div>
  );
}
