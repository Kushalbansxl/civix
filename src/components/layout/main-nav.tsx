"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isActivePath, MAIN_NAV } from "./nav-config";

/** Highlights the current section. Reads the URL, so render it inside <Suspense>. */
export function MainNav() {
  return <MainNavLinks pathname={usePathname()} />;
}

/**
 * The links themselves. With `pathname` null (the Suspense fallback, before
 * the URL is known) nothing is highlighted yet, but every link already works.
 */
export function MainNavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 text-sm md:flex">
      {MAIN_NAV.map((item) => {
        const active = pathname !== null && isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 transition-colors hover:bg-muted hover:text-foreground",
              active ? "bg-muted font-medium text-foreground" : "text-muted-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
