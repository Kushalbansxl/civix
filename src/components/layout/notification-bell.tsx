import { getCurrentUser } from "@/server/auth/session";
import { countUnread } from "@/server/services/notifications";
import { NotificationBellLink } from "./notification-bell-link";

/**
 * The header bell. Signed-out visitors have no notifications, so they get
 * nothing. The first count comes from the server; NotificationBellLink keeps
 * it up to date while the user moves around.
 *
 * Reads the session and the database, so render it inside its own <Suspense>.
 * A slow count then never delays the rest of the header.
 */
export async function NotificationBell() {
  const user = await getCurrentUser();
  if (!user) return null;

  return <NotificationBellLink server={{ count: await countUnread(user.id) }} />;
}
