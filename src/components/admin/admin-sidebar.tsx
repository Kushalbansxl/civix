import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, MapPinned } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/server/auth/session";
import { AdminSidebarNav } from "./admin-sidebar-nav";

/** Reads the session to filter nav items by role, so it renders inside Suspense. */
async function RoleAwareNav() {
  const user = await getCurrentUser();
  if (!user) return null; // the page itself redirects
  return <AdminSidebarNav role={user.role} />;
}

// Fixed widths: shadcn's SidebarMenuSkeleton uses Math.random(), which
// Cache Components rejects because it would be frozen into the prerender.
const SKELETON_WIDTHS = ["70%", "55%", "80%", "60%", "75%", "50%"];

function NavSkeleton() {
  return (
    <div className="space-y-1 p-2" aria-hidden>
      {SKELETON_WIDTHS.map((width) => (
        <div key={width} className="flex h-8 items-center gap-2 rounded-md px-2">
          <Skeleton className="size-4 rounded-md bg-sidebar-accent" />
          <Skeleton className="h-4 bg-sidebar-accent" style={{ width }} />
        </div>
      ))}
    </div>
  );
}

export function AdminSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="Roadeport">
              <Link href="/admin">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/10 text-white ring-1 ring-white/15">
                  <MapPinned className="size-4" aria-hidden />
                </span>
                <span className="grid leading-tight">
                  <span className="font-semibold text-white">Roadeport</span>
                  <span className="text-xs text-sidebar-foreground/65">Government dashboard</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <Suspense fallback={<NavSkeleton />}>
          <RoleAwareNav />
        </Suspense>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Public site">
              <Link href="/">
                <ExternalLink aria-hidden />
                <span>Public site</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
