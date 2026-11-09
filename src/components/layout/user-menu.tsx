import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/server/auth/session";
import { UserMenuDropdown } from "./user-menu-dropdown";

/** Server component: reads the session, so render it inside <Suspense>. */
export async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">Sign in</Link>
        </Button>
        <Button asChild size="sm">
          <Link href="/register">Get started</Link>
        </Button>
      </div>
    );
  }

  return <UserMenuDropdown user={user} />;
}
