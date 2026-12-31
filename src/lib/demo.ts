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
