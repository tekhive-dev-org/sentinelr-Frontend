import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/router";
import MenuOutlinedIcon from "@mui/icons-material/MenuOutlined";
import MenuOpenOutlinedIcon from "@mui/icons-material/MenuOpenOutlined";
import NotificationsOutlinedIcon from "@mui/icons-material/NotificationsOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { getBreadcrumbs } from "../../config/routes";
import AdminProfileMenu from "./AdminProfileMenu";
import styles from "./AdminHeader.module.css";

export default function AdminHeader({
  onSidebarCompactToggle,
  isSidebarCompact,
  badges,
}) {
  const router = useRouter();
  const breadcrumbs = getBreadcrumbs(router.pathname);
  const unreadAlerts = Number(badges?.unreadAlerts) || 0;

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <Link href="/dashboard" className={styles.mobileLogoLink} aria-label="Sentinelr dashboard">
          <Image src="/favicon.png" alt="" width={30} height={30} className={styles.mobileLogo} priority />
        </Link>

        <button
          type="button"
          className={styles.menuButton}
          onClick={onSidebarCompactToggle}
          aria-label={isSidebarCompact ? "Expand navigation" : "Collapse navigation"}
          aria-pressed={isSidebarCompact}
        >
          {isSidebarCompact ? <MenuOutlinedIcon /> : <MenuOpenOutlinedIcon />}
        </button>

        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <ol>
            {breadcrumbs.map((crumb, index) => {
              const isCurrent = index === breadcrumbs.length - 1;
              return (
                <li key={crumb.path ?? `${crumb.label}-${index}`} className={styles.crumb}>
                  {index > 0 ? <ChevronRightIcon className={styles.separator} aria-hidden="true" /> : null}
                  {index === 0 && crumb.path ? (
                    <Link href={crumb.path} className={styles.crumbHome} aria-label={crumb.label}>
                      <HomeOutlinedIcon className={styles.homeIcon} />
                    </Link>
                  ) : crumb.path && !isCurrent ? (
                    <Link href={crumb.path} className={styles.crumbLink}>{crumb.label}</Link>
                  ) : (
                    <span className={styles.crumbCurrent} aria-current="page">{crumb.label}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      <div className={styles.right}>
        <button
          type="button"
          className={styles.notificationButton}
          aria-label={`Open alerts${unreadAlerts > 0 ? `, ${unreadAlerts} unread` : ""}`}
          onClick={() => router.push("/dashboard/alerts")}
        >
          <NotificationsOutlinedIcon />
          {unreadAlerts > 0 ? <span className={styles.badge} aria-hidden="true">{unreadAlerts > 99 ? "99+" : unreadAlerts}</span> : null}
        </button>
        <AdminProfileMenu />
      </div>
    </header>
  );
}
