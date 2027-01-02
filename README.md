# Civix

Civix is a website where people report damaged roads, such as potholes, open
manholes and waterlogging, with a photo and the exact place on a map. Reports
like these often disappear after they are sent. On Civix, everyone can follow
each step in public, from the first photo to the finished repair.

**[Try the live demo](https://civix-demo.vercel.app/demo)** as a citizen, official or admin. No account needed.

> **Civix is a portfolio project.** The reports are examples, and it isn't
> connected to any real authority.

## Who uses it

| Role | What they can do |
|---|---|
| **Citizen** | Report a damaged road, browse reports in a list or on a map, vote, comment, and follow a report to get notifications |
| **Official** | Verify or reject the reports of their own city, set a priority, assign a department, and lead the repair to "resolved" |
| **Admin** | See every city, manage official accounts, departments and categories, review flagged comments, and read the audit log |

Visitors don't need an account to browse reports and the map.

## What I'm most proud of

**The status workflow.** A report can only move along allowed steps:

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Verified
    Pending --> Rejected
    Verified --> UnderProcess: department assigned
    UnderProcess --> WorkInProgress
    WorkInProgress --> Resolved
    Resolved --> Reopened
    Reopened --> UnderProcess
```

Nobody can resolve a report that was never verified, or quietly move a repair
backwards. All the rules are in [one small file](src/lib/issues/workflow.ts).
The buttons and the server both use it, and
[tests](src/lib/issues/workflow.test.ts) protect it. If two officials change
the same report at the same time, the second one is asked to look again instead
of overwriting the first.

## Other decisions worth a look

- **Permissions are checked on the server.** Hiding a button is only for
  convenience; every action checks the role and the city again.
- **Changes are all or nothing.** A status change, its timeline entry, its audit
  log entry and its notifications are saved in one transaction.
- **A safe public demo.** Visitors share the demo accounts, so their passwords
  are locked and other people's details are hidden. The
  [nightly reset](src/server/services/demo-reset.ts) needs a secret and passes
  two independent checks before it deletes anything.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui ·
Lucide · Prisma 7 · PostgreSQL · Better Auth · Zod · Leaflet/OpenStreetMap ·
Cloudinary · Vitest

## Getting started

Requirements: Node.js 22.12+ or 24+, PostgreSQL 15+.

```bash
cp .env.example .env        # then fill in values (see comments in the file)
createdb roadeport_dev
npm install
npm run db:migrate
npm run db:seed
npm run dev                 # http://localhost:3000
```

The seed adds 24 example reports and demo accounts to a local database. With
`DEMO_MODE="true"` in `.env`, you can sign in to them with one click at `/demo`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |
| `npm test` | Run the tests |
| `npm run db:migrate` | Create + apply a migration from schema changes (dev) |
| `npm run db:deploy` | Apply committed migrations (production) |
| `npm run db:seed` | Add categories and departments, plus demo data where it is allowed |
| `npm run live:migrate` / `npm run live:seed` | The same for the real site's database, whose address is in `.env.live` (never committed) |
| `npm run demo:migrate` / `npm run demo:seed` | The same for the demo site's database, in `.env.demo` (never committed) |
| `npm run admin:create -- you@example.com "Head Office"` | Create the first admin of a new site |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:reset` | Drop, re-migrate and re-seed the dev database |

## Documentation

- [Architecture & decisions](docs/ARCHITECTURE.md)
- [Database design](docs/DATABASE.md)
- [Authentication & authorization](docs/AUTH.md)
- [Design system](docs/DESIGN.md)
- [API reference](docs/API.md)
- Environment variables: [`.env.example`](.env.example)
