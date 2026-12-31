import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ContactPhoneIcon from "@mui/icons-material/ContactPhone";
import GppBadOutlinedIcon from "@mui/icons-material/GppBadOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ReplayIcon from "@mui/icons-material/Replay";
import CircularProgress from "@mui/material/CircularProgress";
import styles from "./AlertActions.module.css";

const ACTIVE_ACTIONS = [
  { key: "assign", label: "Assign to me", Icon: AssignmentIndIcon },
  { key: "escalate", label: "Escalate", Icon: ArrowUpwardIcon },
  { key: "recordContact", label: "Mark contacted", Icon: ContactPhoneIcon },
  { key: "falseAlarm", label: "Mark false alarm", Icon: GppBadOutlinedIcon, isDanger: true },
  { key: "resolve", label: "Resolve", Icon: CheckCircleIcon, isDanger: true },
];
const RESOLVED_ACTIONS = [{ key: "reopen", label: "Reopen", Icon: ReplayIcon }];

export default function AlertActions({ alert, onAction, isActionLoading, canManage }) {
  if (!alert) return null;
  if (!canManage) return <div className={styles.readOnlyNotice}>You have view-only access to this incident.</div>;
  const actions = ["resolved", "false_alarm"].includes(alert.status) ? RESOLVED_ACTIONS : ACTIVE_ACTIONS;

  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Incident actions">
      <div className={styles.group}><span className={styles.groupLabel}>Actions</span><div className={styles.buttons}>
        {actions.map(({ key, label, Icon, isDanger }) => {
          const isLoading = isActionLoading === key;
          return <button key={key} type="button" className={`${styles.actionBtn} ${isDanger ? styles.actionBtnDanger : ""} ${isLoading ? styles.actionBtnLoading : ""}`} onClick={() => onAction(key)} disabled={Boolean(isActionLoading)} aria-busy={isLoading}>{isLoading ? <CircularProgress size={16} className={styles.spinner} aria-hidden="true" /> : <Icon className={styles.icon} aria-hidden="true" />}<span>{label}</span></button>;
        })}
      </div></div>
    </div>
  );
}
