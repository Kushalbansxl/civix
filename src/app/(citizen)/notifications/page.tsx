import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { formatDate } from "@/lib/issues/format";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { listNotifications } from "@/server/services/notifications";
import { MarkAllReadButton } from "@/components/notifications/mark-all-read-button";
import { NotificationLink } from "@/components/notifications/notification-link";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();

  const notifications = await listNotifications(user.id);
  const hasUnread = notifications.some(
    (notification) => notification.readAt === null,
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Notifications"
        description="Updates on the reports you follow."
        actions={hasUnread && <MarkAllReadButton />}
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You're all caught up! Updates on the reports you follow will appear here."
        />
      ) : (
        <ul className="space-y-3">
          {notifications.map((notification) => {
            const unread = notification.readAt === null;

            return (
              <li
                key={notification.id}
                className={cn(
                  "relative rounded-xl border p-4 transition-colors hover:bg-muted/50",
                  unread && "border-primary/30 bg-primary/5",
                )}
              >
                <p className={cn(unread && "font-bold")}>
                  {unread && <span className="sr-only">Unread: </span>}
                  {notification.issueId ? (
                    <NotificationLink
                      notificationId={notification.id}
                      issueId={notification.issueId}
                      unread={unread}
                    >
                      {notification.title}
                    </NotificationLink>
                  ) : (
                    notification.title
                  )}
                </p>
                <p className="text-sm">{notification.message}</p>

                <p className="text-xs text-muted-foreground">
                  {formatDate(notification.createdAt)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
