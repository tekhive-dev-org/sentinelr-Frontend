import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import AdminStatCard from "./AdminStatCard";
import styles from "./OverviewStats.module.css";

const METRICS = [
  { label: "Total users", key: "total", icon: PeopleOutlinedIcon, href: "/dashboard/users" },
  { label: "Verified users", key: "verified", icon: VerifiedUserOutlinedIcon, href: "/dashboard/users" },
  { label: "Blocked users", key: "blocked", icon: BlockOutlinedIcon, href: "/dashboard/users" },
  { label: "Active SOS", key: "activeSOS", icon: CampaignOutlinedIcon, href: "/dashboard/alerts" },
];

export default function OverviewStats({ stats, error, isLoading, onRetry }) {
  return (
    <section className={styles.grid} aria-label="Platform summary">
      {METRICS.map((metric) => (
        <AdminStatCard
          key={metric.key}
          icon={metric.icon}
          label={metric.label}
          value={stats?.[metric.key] ?? "—"}
          subtitle="Reported by dashboard API"
          href={metric.href}
          error={Boolean(error)}
          isLoading={isLoading}
          onRetry={onRetry}
        />
      ))}
    </section>
  );
}
