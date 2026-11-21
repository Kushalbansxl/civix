# Roadeport — Architecture

## 1. Product in one paragraph

Roadeport is a location-first civic platform. **Citizens** report road damage
(photos + exact map pin), discover and upvote issues near them, comment, follow,
and track each report through a transparent, append-only status timeline.
**Government officials** work a queue scoped to their jurisdiction: verify or
reject, set a RED / YELLOW / GREEN priority, assign a department, move the
issue through its lifecycle, and attach repair evidence. **Platform admins**
manage users, officials, departments, jurisdictions, categories and
moderation. Every privileged action is audited. AI (image analysis, risk
scoring, suggested priority) is a later, optional layer — never a dependency.

## 2. Technical architecture

```
Browser ──► Next.js App Router (Vercel)
             ├─ Server Components  → read data directly via services
             ├─ Server Actions     → form mutations (report, comment, admin actions)
             ├─ Route Handlers     → REST API (/api/...) for client fetches, map, auth
             │
             └─ src/server/  (server-only)
                 ├─ auth/        Better Auth config, session + permission helpers
                 ├─ services/    business rules + authorization (one place)
                 ├─ storage/     StorageProvider interface → Cloudinary impl
                 ├─ ai/          (Phase 6) analysis provider interface
                 └─ db.ts        Prisma client (pg driver adapter)
                        │
                        ▼
                  PostgreSQL (local / Neon)      Cloudinary (images)
```

**Rule of thumb:** UI components never touch Prisma. Route handlers and server
actions are thin: parse input with Zod → get session → call a service.
Services own the business rules *and* the authorization check, so the same rule
applies no matter which entry point calls it.

### Key decisions

| Decision | Choice | Why |
|---|---|---|
| Auth | **Better Auth** (email + password, DB sessions) | Maintained, Next.js-native, scrypt password hashing, built-in auth rate limiting, Prisma adapter. DB sessions can be revoked instantly (needed when an official is deactivated). Auth.js's credentials provider is JWT-only and leaves registration/hashing to you; the Auth.js project itself now points new projects to Better Auth. |
| Roles | `role` column (CITIZEN / OFFICIAL / ADMIN), `input: false` | Sign-up can never set a role. Only an admin promotes users. Checked server-side on every protected operation. |
| Jurisdiction | `Jurisdiction` → `Department` → `DepartmentMember` | An official may manage an issue only if its `jurisdictionId` belongs to one of their departments. Issues are matched to a jurisdiction by city at creation; unmatched issues go to admins. |
| Categories | Table, not enum | Admins must manage categories at runtime; an enum needs a migration for each change. |
| Location | `latitude`/`longitude` floats + composite B-tree index | Bounding-box map queries are fast enough for an MVP. PostGIS (available on Neon) is a drop-in optimisation for radius search later. |
| History | Append-only `IssueUpdate`, `PriorityChange`, `IssueAssignment`, `AuditLog` | Status is never overwritten without a record. Every multi-step admin action runs in a transaction. |
| Deletion | Soft delete for issues; `Restrict` on history-bearing FKs | Prevents accidentally destroying evidence or audit trails. |
| Counters | `upvoteCount`, `commentCount` on `RoadIssue` | "Sort by most upvoted" becomes an index scan. Updated in the same transaction as the vote (vote uniqueness is enforced by the DB). |
| Images | `StorageProvider` interface, Cloudinary implementation | Only URLs + provider IDs stored in Postgres; provider swappable. |
| Rate limiting | Better Auth limiter for auth; Postgres-backed limiter for app mutations (`src/server/rate-limit.ts`) | No Redis until there is a real need. |
| Photo uploads | Browser compresses → one `POST /api/uploads` per photo → server checks magic bytes → storage → signed upload token; the report references photos only by token | Each request stays under serverless body limits (4.5 MB on Vercel); every file is validated server-side; nobody can attach arbitrary URLs or another user's upload. Re-encoding in the browser also strips EXIF (GPS, device). |
| Geocoding | Server-side proxy to OpenStreetMap Nominatim, cached with `"use cache"`, rate-limited per user | Meets Nominatim's usage policy (identifying User-Agent, caching, low volume). Swappable for a paid geocoder in one file. |
| Server actions vs REST | Report form uses a server action; services are reusable by REST route handlers later | Less boilerplate for first-party forms; business rules live in services either way. |
| AI | Deferred; tables added in Phase 6 | Adding `AiAnalysis`/`RiskAssessment` is an additive migration; priority history already supports system-suggested rows. |

## 3. Folder structure

```
prisma/
  schema.prisma            single source of truth for the DB
  migrations/              generated, committed
  seed.ts                  categories, jurisdictions, departments (+ demo users later)
docs/                      architecture, database, API docs
src/
  app/
    (public)/              landing, explore (/issues), issue detail, map
    (auth)/                login, register
    (citizen)/             dashboard, report, my-reports, notifications, profile
    admin/                 official + admin dashboard (overview, issues, map, analytics, departments, users)
    api/
      auth/[...all]/       Better Auth handler
      issues/ map/ admin/ notifications/
  components/
    ui/                    shadcn/ui primitives (generated, lightly customised)
    layout/                headers, sidebars, shells
    issues/                IssueCard, StatusBadge, PriorityBadge, Timeline …
    map/                   Leaflet map, location picker (client-only)
    admin/                 data tables, stat cards
  lib/                     isomorphic helpers: utils, constants, formatters
    validations/           Zod schemas shared by forms and the server
  server/                  server-only code (never imported by client components)
    auth/  services/  storage/  db.ts  env.ts
  generated/prisma/        Prisma client (git-ignored, built by `prisma generate`)
```

## 4. Implementation sequence

1. **Foundation** — Next.js 16, Tailwind 4, shadcn/ui, Prisma 7 + Postgres, schema, seed. ✅
2. **Auth & RBAC** — Better Auth, register/login/logout, session helpers, permission map, proxy, demo users. ✅
3. **App shell & design system** — brand tokens, layouts, status/priority badges, empty/loading/error states, landing page. ✅
4. **Report an issue** — storage abstraction + Cloudinary, image validation, GPS + Leaflet picker, create-issue service, My reports. ✅
5. **Explore & detail** — server-side search/filter/sort with pagination, issue detail, public timeline.
6. **Map** — bounding-box API, priority-coloured markers, previews.
7. **Community** — votes, comments, follows, notifications, rate limiting.
8. **Government dashboard** — queue, verify/reject, status transitions, assignment, evidence, audit log.
9. **Priority & analytics** — priority management, statistics, admin management screens.
10. **Hardening & deploy** — tests, Neon + Vercel, docs.
11. **AI (future)** — analysis, risk scoring, suggested priority.
