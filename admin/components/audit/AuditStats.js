import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import TodayOutlinedIcon from "@mui/icons-material/TodayOutlined";
import DateRangeOutlinedIcon from "@mui/icons-material/DateRangeOutlined";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import styles from "./AuditStats.module.css";

const STAT_CARDS = [
  { key: "total", label: "Total events", icon: AssessmentOutlinedIcon, accent: "accentPurple" },
  { key: "today", label: "Today", icon: TodayOutlinedIcon, accent: "accentGreen" },
  { key: "thisWeek", label: "This week", icon: DateRangeOutlinedIcon, accent: "accentBlue" },
  { key: "uniqueActors", label: "Unique admins", icon: PeopleOutlinedIcon, accent: "accentAmber" },
];

function StatCardSkeleton() {
  return <div className={styles.card}><div className={styles.iconSkeleton} /><div className={styles.valueSkeleton} /><div className={styles.labelSkeleton} /></div>;
}

export default function AuditStats({ stats, isLoading }) {
  if (isLoading && !stats) return <div className={styles.grid} aria-label="Loading audit statistics"><StatCardSkeleton /><StatCardSkeleton /></div>;
  if (!stats || typeof stats !== "object") return null;
  const returnedCards = STAT_CARDS.filter((card) => stats[card.key] != null);
  if (!returnedCards.length) return null;

  return <div className={styles.grid} aria-label="Audit statistics">{returnedCards.map((card) => { const Icon = card.icon; return <div key={card.key} className={`${styles.card} ${styles[card.accent]}`}><div className={styles.iconBox}><Icon className={styles.icon} aria-hidden="true" /></div><div><p className={styles.valueText}>{stats[card.key]}</p><p className={styles.label}>{card.label}</p></div></div>; })}</div>;
}
