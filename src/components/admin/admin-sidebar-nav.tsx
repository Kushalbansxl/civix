"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/generated/prisma/enums";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { hasPermission } from "@/lib/auth/permissions";
import { ADMIN_NAV } from "./admin-nav-config";

function isActive(pathname: string, href: string) {
  // "/admin" (Overview) must match exactly, or it would be active everywhere.
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminSidebarNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  return ADMIN_NAV.map((group) => {
    const items = group.items.filter((item) => hasPermission(role, item.permission));
    if (items.length === 0) return null;
    return (
      <SidebarGroup key={group.label}>
        <SidebarGroupLabel className="text-sidebar-foreground/55">{group.label}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {items.map(({ href, label, icon: Icon }) => (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton asChild isActive={isActive(pathname, href)} tooltip={label}>
                  <Link href={href} onClick={() => isMobile && setOpenMobile(false)}>
                    <Icon aria-hidden />
                    <span>{label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  });
}
