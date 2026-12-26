import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { MainNav, MainNavLinks } from "./main-nav";
import { MobileNav, MobileNavFallback } from "./mobile-nav";
import { NotificationBell } from "./notification-bell";
import { UserMenu } from "./user-menu";

/**
 * The header shell is static (prerendered). Parts that need request data
 * stream in behind their own Suspense boundaries: the navs read the URL
 * (to highlight the current page) and the bell and account menu read the session.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-6 sm:px-6">
        <Suspense fallback={<MobileNavFallback />}>
          <MobileNav />
        </Suspense>
        <Logo />
        <Suspense fallback={<MainNavLinks pathname={null} />}>
          <MainNav />
        </Suspense>
        <div className="ml-auto flex items-center gap-2">
          <Suspense fallback={null}>
            <NotificationBell />
          </Suspense>
          <Suspense fallback={<Skeleton className="h-8 w-28 rounded-lg" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
