import LinkOffIcon from "@mui/icons-material/LinkOff";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";
import CircularProgress from "@mui/material/CircularProgress";
import styles from "./DeviceActions.module.css";

const ACTIONS = [
  { key: "revoke", label: "Revoke Access", Icon: LinkOffIcon, danger: true },
  { key: "unpair", label: "Unpair Device", Icon: LinkOffIcon, danger: true },
  { key: "flag", label: "Flag Device", Icon: ReportProblemOutlinedIcon },
];

export default function DeviceActions({ device, onAction, isActionLoading }) {
  if (!device) return null;
  const status = String(device.deviceStatus || device.pairingState || "").toLowerCase();
  const visibleActions = ACTIONS.filter((action) => {
    if (action.key === "revoke" && status === "revoked") return false;
    if (action.key === "unpair" && status === "unpaired") return false;
    if (action.key === "flag" && (device.flagged || device.isFlagged)) return false;
    return true;
  });
  if (visibleActions.length === 0) return null;

  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Device actions">
      <div className={styles.groupWrapper}>
        <div className={styles.group}>
          <span className={styles.groupLabel}>Operations</span>
          <div className={styles.buttons}>
            {visibleActions.map(({ key, label, Icon, danger }) => {
              const isLoading = isActionLoading === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`${styles.actionBtn} ${
                    danger ? styles.actionBtnDanger : ""
                  } ${isLoading ? styles.actionBtnLoading : ""}`}
                  onClick={() => onAction(key, device)}
                  disabled={Boolean(isActionLoading)}
                  aria-label={label}
                  aria-busy={isLoading}
                >
                  {isLoading
                    ? <CircularProgress size={16} className={styles.spinner} aria-hidden="true" />
                    : <Icon className={styles.icon} aria-hidden="true" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
