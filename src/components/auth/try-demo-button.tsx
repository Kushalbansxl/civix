import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { demoPageUrl } from "@/lib/demo";
import { env } from "@/server/env";

/** Opens the demo, here or on its own site. Nothing at all when there is no demo. */
export function TryDemoButton({ children, ...props }: ComponentProps<typeof Button>) {
  const url = demoPageUrl({ demoMode: env.DEMO_MODE, demoUrl: env.DEMO_URL });
  if (!url) return null;
  // <a>, not <Link>: the demo is usually another website.
  return (
    <Button asChild {...props}>
      <a href={url}>{children}</a>
    </Button>
  );
}
