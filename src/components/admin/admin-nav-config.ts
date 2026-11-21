import {
  Building2,
  ChartColumn,
  ClipboardCheck,
  Flag,
  LayoutDashboard,
  ListTodo,
  Map,
  ScrollText,
  Tags,
  UsersRound,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/auth/permissions";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  permission: Permission;
};

export type AdminNavGroup = { label: string; items: AdminNavItem[] };

/**
 * Sidebar sections. Items the viewer lacks permission for are hidden —
 * purely cosmetic; each page enforces its own permission on the server.
 */
export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "Operations",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, permission: "dashboard:access" },
      { href: "/admin/issues", label: "All reports", icon: ListTodo, permission: "issue:review" },
      { href: "/admin/verification", label: "Pending verification", icon: ClipboardCheck, permission: "issue:review" },
      { href: "/admin/assignments", label: "Assignments", icon: Waypoints, permission: "issue:review" },
      { href: "/admin/map", label: "Geographic map", icon: Map, permission: "issue:review" },
    ],
  },
  {
    label: "Insights",
    items: [{ href: "/admin/analytics", label: "Analytics", icon: ChartColumn, permission: "dashboard:access" }],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/departments", label: "Departments", icon: Building2, permission: "departments:manage" },
      { href: "/admin/users", label: "Users & officials", icon: UsersRound, permission: "users:manage" },
      { href: "/admin/categories", label: "Categories", icon: Tags, permission: "categories:manage" },
      { href: "/admin/moderation", label: "Moderation", icon: Flag, permission: "content:moderate" },
      { href: "/admin/audit-log", label: "Audit log", icon: ScrollText, permission: "audit:view" },
    ],
  },
];
