import DevicesOutlinedIcon from "@mui/icons-material/DevicesOutlined";
import WifiIcon from "@mui/icons-material/Wifi";
import WifiOffIcon from "@mui/icons-material/WifiOff";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import TimerOffIcon from "@mui/icons-material/TimerOff";
import BlockIcon from "@mui/icons-material/Block";
import ReplayIcon from "@mui/icons-material/Replay";
import styles from "./DevicesStats.module.css";

const METRICS = [
  { key: "total", aliases: ["totalDevices"], label: "Total devices", icon: DevicesOutlinedIcon, accent: "accentSlate" },
  { key: "online", aliases: ["onlineDevices"], label: "Online", icon: WifiIcon, accent: "accentGreen" },
  { key: "offline", aliases: ["offlineDevices"], label: "Offline", icon: WifiOffIcon, accent: "accentGrey" },
  { key: "unpaired", aliases: ["unpairedDevices"], label: "Unpaired", icon: LinkOffIcon, accent: "accentAmber" },
  { key: "inactive", aliases: ["inactiveDevices"], label: "Inactive", icon: TimerOffIcon, accent: "accentSlate" },
  { key: "revoked", aliases: ["revokedDevices"], label: "Revoked", icon: BlockIcon, accent: "accentRed" },
];

function metricValue(stats, metric) {
  const keys = [metric.key, ...metric.aliases];
  for (const key of keys) {
    const value = stats?.[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return null;
}

function StatCardSkeleton() {
  return <div className={styles.card}><div className={styles.iconBox}><div className={styles.iconSkeleton} /></div><div className={styles.valueSkeleton} /><div className={styles.labelSkeleton} /></div>;
}

export default function DevicesStats({ stats, isLoading, error, onRetry }) {
  if (isLoading) {
    return <div className={styles.grid} aria-label="Loading device statistics">{Array.from({ length: 3 }, (_, index) => <StatCardSkeleton key={index} />)}</div>;
  }

  if (error) {
    return <div className={styles.statsError} role="status"><span>Device statistics are unavailable.</span><button type="button" onClick={onRetry}><ReplayIcon /> Retry</button></div>;
  }

  const availableMetrics = METRICS.map((metric) => ({ ...metric, value: metricValue(stats, metric) })).filter((metric) => metric.value !== null);
  if (availableMetrics.length === 0) return null;

  return (
    <section className={styles.grid} aria-label="Device statistics">
      {availableMetrics.map((metric) => {
        const Icon = metric.icon;
        return <article key={metric.key} className={`${styles.card} ${styles[metric.accent]}`}><div className={styles.iconBox}><Icon className={styles.icon} /></div><p className={styles.valueText}>{metric.value}</p><p className={styles.label}>{metric.label}</p></article>;
      })}
    </section>
  );
}
