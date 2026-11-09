# Database

PostgreSQL + Prisma 7. Schema: [`prisma/schema.prisma`](../prisma/schema.prisma).

## Setup

```bash
createdb roadeport_dev          # or use a Neon database
cp .env.example .env            # set DATABASE_URL and BETTER_AUTH_SECRET
npm install                     # also runs `prisma generate`
npm run db:migrate              # apply migrations
npm run db:seed                 # categories, jurisdictions, departments
npm run db:studio               # optional: browse data
```

Prisma 7 notes: the connection URL lives in `prisma.config.ts` (not the schema),
the client is generated to `src/generated/prisma`, and it connects through the
`@prisma/adapter-pg` driver adapter (see `src/server/db.ts`).

## Entities

| Group | Models |
|---|---|
| Auth (Better Auth) | `User`, `Session`, `Account` (holds the password hash), `Verification` |
| Organisation | `Jurisdiction`, `Department`, `DepartmentMember`, `IssueCategory` |
| Issues | `RoadIssue`, `IssueImage` |
| Community | `Vote`, `Comment`, `IssueFollower`, `Notification`, `ContentFlag` |
| History | `IssueUpdate` (status timeline), `PriorityChange`, `IssueAssignment`, `AuditLog` |

## Enums

`Role`, `IssueStatus`, `Priority` (RED → YELLOW → GREEN, ordered so ascending
sort = most urgent first), `RejectionReason`, `IssueImageType`,
`NotificationType`, `FlagStatus`.

## Rules enforced by the database

- One vote / one follow per user per issue — `@@unique([userId, issueId])`.
- Issues require `latitude`, `longitude`, a category and a reporter (NOT NULL FKs).
- History rows (`IssueUpdate`, `PriorityChange`, `IssueAssignment`) and issues
  use `onDelete: Restrict` on their author, so deleting a user can't silently
  erase evidence. Users are deactivated (`deactivatedAt`), not deleted.
- `AuditLog.entityId` is intentionally not a foreign key, so audit entries
  outlive the entity they describe.
- Issues are soft-deleted (`deletedAt`); votes are never removed by a status change.

## Rules enforced by services (not expressible in the schema)

- Allowed status transitions (e.g. RESOLVED → REOPENED, not RESOLVED → PENDING).
- REJECTED requires a `rejectionReason` and remarks.
- Officials act only within their jurisdictions; a user cannot verify their own report.
- Status, priority and assignment changes write their history row, the issue
  update, notifications and an `AuditLog` entry in **one transaction**.

## Indexes

`RoadIssue`: `(status, createdAt)`, `priority`, `categoryId`, `createdAt`,
`upvoteCount`, `createdById`, `(jurisdictionId, status)`,
`assignedDepartmentId`, `(city, locality)`, `(latitude, longitude)`.
History tables are indexed on `(issueId, createdAt)` for timelines.

## Planned changes

- **Text search**: `pg_trgm` GIN indexes on city/locality/address for fast `ILIKE`.
- **Geo**: PostGIS `geography(Point)` column + GiST index for radius queries.
- **AI (Phase 6)**: `AiAnalysis` and `RiskAssessment` tables (additive migration).
