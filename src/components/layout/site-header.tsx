import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { MainNav } from "./main-nav";
import { MobileNav } from "./mobile-nav";
import { UserMenu } from "./user-menu";

/**
 * The header shell is static (prerendered); only the account area reads the
 * session, so it streams in behind its own Suspense boundary.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-6 sm:px-6">
        <MobileNav />
        <Logo />
        <MainNav />
        <div className="ml-auto">
          <Suspense fallback={<Skeleton className="h-8 w-28 rounded-lg" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
