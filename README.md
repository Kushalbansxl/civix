# Roadeport

Citizen-driven road damage reporting and management platform. Citizens report
potholes and road hazards with photos and an exact location; government
officials verify, prioritise, assign and resolve them with a transparent,
auditable timeline.

> Status: **Citizens can submit reports.** Schema, auth and role-based access,
> design system, and issue reporting (photos, GPS/map location, My reports).
> Next: explore, search and issue detail pages.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui ·
Lucide · Prisma 7 · PostgreSQL · Better Auth · Zod · Leaflet/OpenStreetMap ·
Cloudinary

## Getting started

Requirements: Node.js 20+, PostgreSQL 15+.

```bash
cp .env.example .env        # then fill in values (see comments in the file)
createdb roadeport_dev
npm install
npm run db:migrate
npm run db:seed
npm run dev                 # http://localhost:3000
```

The seed creates demo citizen / official / admin accounts for local
development — see [docs/AUTH.md](docs/AUTH.md#demo-accounts-development-only).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |
| `npm run db:migrate` | Create + apply a migration from schema changes (dev) |
| `npm run db:deploy` | Apply committed migrations (production) |
| `npm run db:seed` | Seed reference data |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:reset` | Drop, re-migrate and re-seed the dev database |

## Documentation

- [Architecture & decisions](docs/ARCHITECTURE.md)
- [Database design](docs/DATABASE.md)
- [Authentication & authorization](docs/AUTH.md)
- [Design system](docs/DESIGN.md)
- [API reference](docs/API.md)
- Environment variables: [`.env.example`](.env.example)
