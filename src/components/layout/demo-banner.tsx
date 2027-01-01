import Link from "next/link";
import { env } from "@/server/env";

/** On every page of the public demo site (Decision D2), and nowhere else. */
export function DemoBanner() {
  if (!env.DEMO_MODE) return null;

  return (
    <p className="bg-primary px-4 py-2 text-center text-xs text-primary-foreground sm:text-sm">
      Demo site: the reports aren&apos;t real, and everything resets every night.{" "}
      <Link href="/demo" className="font-medium underline underline-offset-4">
        Choose a view
      </Link>
    </p>
  );
}
