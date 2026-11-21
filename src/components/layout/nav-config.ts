import { Camera, Compass, Map, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** Primary navigation of the citizen-facing site. */
export const MAIN_NAV: NavItem[] = [
  { href: "/issues", label: "Explore", icon: Compass },
  { href: "/map", label: "Map", icon: Map },
  { href: "/report", label: "Report an issue", icon: Camera },
];

/** True when `pathname` is `href` or one of its sub-pages. */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
