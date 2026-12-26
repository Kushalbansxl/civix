"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

type NotificationBellLinkProps = {
  /**
   * The count from the server. An object, not a plain number: every server
   * render sends a NEW object, so we notice a fresh answer even when the
   * number happens to be the same as before.
   */
  server: { count: number };
};

/**
 * Link to /notifications with the unread count.
 *
 * The header lives in a layout, which Next.js keeps in place while the user
 * moves between pages, so the server count alone would go stale. This asks
 * for the current count whenever the page changes.
 */
export function NotificationBellLink({ server }: NotificationBellLinkProps) {
  const pathname = usePathname();
  const [latest, setLatest] = useState({ server, count: server.count });

  // The server rendered again (e.g. refresh() after "Mark all as read"): its
  // answer replaces whatever we fetched before.
  if (latest.server !== server) setLatest({ server, count: server.count });

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/notifications/unread-count", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { count: number } | null) => {
        if (body) setLatest({ server, count: body.count });
      })
      .catch(() => {
        // Cancelled or offline: keep the last known count. The bell is a
        // convenience, so it never shows an error.
      });

    // Moving on before the answer arrives cancels it, so an old count can
    // never overwrite a newer one.
    return () => controller.abort();
  }, [pathname, server]);

  const { count } = latest;

  return (
    <Button asChild variant="ghost" size="icon" className="relative">
      <Link href="/notifications" aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}>
        <Bell aria-hidden />
        {count > 0 && (
          // Hidden from screen readers: the link's aria-label already says the number.
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground tabular-nums"
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>
    </Button>
  );
}
