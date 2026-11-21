"use client";

import { RouteError, type RouteErrorProps } from "@/components/shared/route-error";

// Keeps this section's header/sidebar visible when a page inside it fails.
export default function Error(props: RouteErrorProps) {
  return <RouteError {...props} />;
}
