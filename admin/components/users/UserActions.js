import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import RestoreOutlinedIcon from "@mui/icons-material/RestoreOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import GppBadOutlinedIcon from "@mui/icons-material/GppBadOutlined";
import PauseCircleOutlinedIcon from "@mui/icons-material/PauseCircleOutlined";
import CircularProgress from "@mui/material/CircularProgress";
import Tooltip from "@mui/material/Tooltip";
import styles from "./UserActions.module.css";

const ACTION_GROUPS = [
  {
    key: "operations",
    label: "Operations",
    items: [
      { key: "verifyUser", label: "Verify", Icon: VerifiedUserOutlinedIcon },
      { key: "rejectUser", label: "Reject", Icon: GppBadOutlinedIcon },
      { key: "blockUser", label: "Block", Icon: BlockOutlinedIcon },
      { key: "unblockUser", label: "Unblock", Icon: BlockOutlinedIcon },
      { key: "suspendUser", label: "Suspend", Icon: PauseCircleOutlinedIcon },
      { key: "restoreUser", label: "Restore", Icon: RestoreOutlinedIcon },
    ],
  },
  {
    key: "danger",
    label: "Danger",
    items: [
      { key: "deleteUser", label: "Delete User", Icon: DeleteOutlineOutlinedIcon },
    ],
  },
];

function resolveVisibleItems(items, user) {
  const status = String(user?.status || "").toLowerCase();
  const isBlocked = status === "blocked" || user?.blocked === true;
  const isSuspended = status === "suspended" || user?.suspended === true;
  return items.filter((item) => {
    if (item.key === "restoreUser") return isBlocked || isSuspended;
    if (item.key === "blockUser") return !isBlocked && !isSuspended;
    if (item.key === "suspendUser") return !isSuspended && !isBlocked;
    if (item.key === "unblockUser") return isBlocked;
    if (item.key === "verifyUser") return !user?.verified;
    if (item.key === "rejectUser") return user?.verified;
    return true;
  });
}

export default function UserActions({
  user,
  currentAdminId,
  onAction,
  isActionLoading,
}) {
  if (!user) return null;
  const isSelf = String(user.id) === String(currentAdminId);

  return (
    <div className={styles.toolbar} role="toolbar" aria-label="User actions">
      {ACTION_GROUPS.map((group, groupIndex) => {
        const visibleItems = resolveVisibleItems(group.items, user);
        if (visibleItems.length === 0) return null;
        return (
          <div key={group.key} className={styles.groupWrapper}>
            {groupIndex > 0 ? <div className={styles.divider} aria-hidden="true" /> : null}
            <div className={styles.group}>
              <span className={styles.groupLabel}>{group.label}</span>
              <div className={styles.buttons}>
                {visibleItems.map(({ key, label, Icon }) => {
                  const isLoading = isActionLoading === key;
                  const button = (
                    <button
                      key={key}
                      type="button"
                      className={`${styles.actionBtn} ${
                        group.key === "danger" ? styles.actionBtnDanger : ""
                      } ${isLoading ? styles.actionBtnLoading : ""}`}
                      onClick={() => onAction(key, user)}
                      disabled={Boolean(isActionLoading) || isSelf}
                      aria-label={label}
                      aria-busy={isLoading}
                    >
                      {isLoading
                        ? <CircularProgress size={16} className={styles.spinner} aria-hidden="true" />
                        : <Icon className={styles.icon} aria-hidden="true" />}
                      <span>{label}</span>
                    </button>
                  );
                  return isSelf ? (
                    <Tooltip key={key} title="Cannot modify your own account" arrow>
                      <span className={styles.btnWrapper}>{button}</span>
                    </Tooltip>
                  ) : button;
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
