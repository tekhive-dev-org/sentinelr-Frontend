import { ADMIN_PERMISSIONS } from "../constants/permissions";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import DevicesOutlinedIcon from "@mui/icons-material/DevicesOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";

export const ADMIN_ROUTES = Object.freeze([
  {
    group: "Overview",
    items: [
      {
        id: "dashboard",
        label: "Overview",
        path: "/dashboard",
        icon: DashboardOutlinedIcon,
        permission: ADMIN_PERMISSIONS.DASHBOARD_VIEW,
        exact: true,
      },
    ],
  },
  {
    group: "Users & Devices",
    items: [
      {
        id: "users",
        label: "Users",
        path: "/dashboard/users",
        icon: PeopleOutlinedIcon,
        permission: ADMIN_PERMISSIONS.USERS_VIEW,
      },
      {
        id: "devices",
        label: "Devices",
        path: "/dashboard/devices",
        icon: DevicesOutlinedIcon,
        permission: ADMIN_PERMISSIONS.DEVICES_VIEW,
      },
    ],
  },
  {
    group: "Safety",
    items: [
      {
        id: "alerts",
        label: "Alerts",
        path: "/dashboard/alerts",
        icon: CampaignOutlinedIcon,
        permission: ADMIN_PERMISSIONS.ALERTS_VIEW,
        badgeKey: "unreadAlerts",
      },
    ],
  },
  {
    group: "Operations",
    items: [
      {
        id: "subscriptions",
        label: "Subscriptions",
        path: "/dashboard/subscriptions",
        icon: CreditCardOutlinedIcon,
        permission: ADMIN_PERMISSIONS.SUBSCRIPTIONS_VIEW,
      },
    ],
  },
  {
    group: "Administration",
    items: [
      {
        id: "audit",
        label: "Audit Logs",
        path: "/dashboard/audit",
        icon: HistoryOutlinedIcon,
        permission: ADMIN_PERMISSIONS.AUDIT_VIEW,
      },
      {
        id: "settings",
        label: "Maintenance",
        path: "/dashboard/settings",
        icon: SettingsOutlinedIcon,
        permission: ADMIN_PERMISSIONS.SETTINGS_VIEW,
      },
    ],
  },
]);

export function getRouteConfig(pathname) {
  for (const group of ADMIN_ROUTES) {
    for (const item of group.items) {
      if (item.exact) {
        if (pathname === item.path) return { group: group.group, ...item };
      } else if (pathname.startsWith(item.path)) {
        return { group: group.group, ...item };
      }
    }
  }
  return null;
}

export function getBreadcrumbs(pathname) {
  const crumbs = [{ label: "Dashboard", path: "/dashboard" }];
  const config = getRouteConfig(pathname);
  if (config && config.path !== "/dashboard") {
    if (config.group !== "Overview") crumbs.push({ label: config.group, path: null });
    crumbs.push({ label: config.label, path: config.path });
  }
  return crumbs;
}
