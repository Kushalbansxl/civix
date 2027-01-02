/**
 * The public demo site (DEMO_MODE=true): one-click sign-in to shared
 * accounts, a banner on every page, and a database that is reset every night.
 */

/** In this public repository, so it protects nothing: see maySeedDemoData(). */
export const DEMO_PASSWORD = "civix-demo-123";

/** The accounts behind the "Try as…" buttons. */
export const DEMO_ACCOUNTS = {
  CITIZEN: "citizen@civix.dev",
  OFFICIAL: "official.pune@civix.dev",
  ADMIN: "admin@civix.dev",
} as const;

export type DemoRole = keyof typeof DEMO_ACCOUNTS;

/**
 * Accounts that many strangers use at once. Nobody may change their password
 * or end their sessions: the first visitor could lock out everyone else.
 */
export function isDemoAccount(email: string): boolean {
  return (Object.values(DEMO_ACCOUNTS) as string[]).includes(email.toLowerCase());
}

/**
 * Whether `npm run db:seed` may add the demo accounts and reports.
 *
 * Their password is in this public repository, and one of them is an ADMIN,
 * so they must never reach a real site. Looking at NODE_ENV isn't enough: it
 * says where the COMMAND runs, and seeding a live database from a laptop
 * still looks like "development". What matters is where the DATA goes:
 *  - a database on this computer → yes
 *  - any other database → only when DEMO_MODE is switched on explicitly
 */
export function maySeedDemoData(environment: { DATABASE_URL?: string; DEMO_MODE?: string }): boolean {
  if (environment.DEMO_MODE === "true") return true;
  try {
    const { hostname } = new URL(environment.DATABASE_URL ?? "");
    return ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  } catch {
    return false; // unreadable address: the safe answer
  }
}

/**
 * Whether the nightly reset may delete EVERYTHING in this database. That
 * can't be undone, so two independent checks must both say yes:
 *  - the setting: DEMO_MODE is on
 *  - the data: the shared demo admin exists AND is an admin, which is only true
 *    in demo databases (anyone can register with that address, but as a citizen)
 * If the demo's settings are ever copied to a real site, the data still says no.
 */
export function mayResetDemo(site: { demoMode: boolean; hasDemoAdmin: boolean }): boolean {
  return site.demoMode && site.hasDemoAdmin;
}

/**
 * Where "Try the demo" leads, or null when there is no demo:
 *  - on the demo site itself: its own page
 *  - on the real site: the demo's address (DEMO_URL), a separate site with a
 *    separate database, because there anyone can be an admin
 */
export function demoPageUrl(site: { demoMode: boolean; demoUrl?: string }): string | null {
  if (site.demoMode) return "/demo";
  return site.demoUrl ? new URL("/demo", site.demoUrl).href : null;
}
