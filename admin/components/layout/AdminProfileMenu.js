import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import { useAdminAuth } from "../../context/AuthContext";
import styles from "./AdminProfileMenu.module.css";

function getInitials(name) {
  if (!name) return "A";
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] || ""}${parts.length > 1 ? parts.at(-1)?.[0] || "" : ""}`.toUpperCase();
}

export default function AdminProfileMenu() {
  const { adminUser, logout } = useAdminAuth();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointer = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const displayName = adminUser?.name || adminUser?.userName || "Admin";
  const displayEmail = adminUser?.email || "";

  return (
    <div className={styles.container} ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        onClick={() => setIsOpen((current) => !current)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="admin-account-popover"
      >
        <span className={styles.avatar} aria-hidden="true">{getInitials(displayName)}</span>
        <span className={styles.userInfo}>
          <span className={styles.userName}>{displayName}</span>
          {displayEmail ? <span className={styles.userEmail}>{displayEmail}</span> : null}
        </span>
        <span className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ""}`} aria-hidden="true" />
      </button>

      {isOpen ? (
        <div id="admin-account-popover" className={styles.dropdown} aria-label="Account options">
          <Link href="/dashboard/settings" className={styles.menuItem} onClick={() => setIsOpen(false)}>
            <SettingsOutlinedIcon className={styles.menuIcon} />
            Maintenance
          </Link>
          <div className={styles.divider} />
          <button
            type="button"
            className={`${styles.menuItem} ${styles.logoutItem}`}
            onClick={() => {
              setIsOpen(false);
              logout();
            }}
          >
            <LogoutOutlinedIcon className={styles.menuIcon} />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
