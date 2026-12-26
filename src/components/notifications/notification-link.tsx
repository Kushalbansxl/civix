"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { markReadAction } from "@/app/(citizen)/notifications/actions";

type NotificationLinkProps = {
  notificationId: string;
  issueId: string;
  unread: boolean;
  children: ReactNode;
};

/** Opens the report and marks the notification as read. */
export function NotificationLink({
  notificationId,
  issueId,
  unread,
  children,
}: NotificationLinkProps) {
  function handleClick() {
    if (unread) {
      markReadAction(notificationId);
    }
  }

  return (
    <Link href={`/issues/${issueId}`} className="after:absolute after:inset-0" onClick={handleClick}>
      {children}
    </Link>
  );
}
