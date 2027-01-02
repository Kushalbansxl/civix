# Authentication & authorization

## Stack
[Better Auth](https://www.better-auth.com) with email + password, the Prisma
adapter, and **database sessions** (an httpOnly cookie holds an opaque token;
the `sessions` table is the source of truth).

| File | Role |
|---|---|
| `src/server/auth/auth.ts` | Better Auth config (server only) |
| `src/app/api/auth/[...all]/route.ts` | Mounts `/api/auth/*` (sign-up, sign-in, sign-out, get-session) |
| `src/server/auth/session.ts` | **Data Access Layer**: `getCurrentUser`, `requireUser`, `requirePermission` |
| `src/lib/auth/permissions.ts` | Role → permission map (shared by UI and server) |
| `src/lib/auth-client.ts` | Browser client (`signIn`, `signUp`, `signOut`) |
| `src/proxy.ts` | Optimistic redirect to `/login` when no session cookie |
| `src/lib/validations/auth.ts` | Zod schemas shared by forms and the server hook |

## Request flow for a protected page
1. `proxy.ts` — no session cookie? redirect to `/login?next=…` (cheap, no DB).
2. The page calls `requireUser()` / `requirePermission()` — validates the
   session against the database and checks the role. **This is the real check.**
3. Services (coming next) additionally check row-level rules such as jurisdiction.

Layouts are deliberately *not* used as the security boundary: they don't
re-render on every client navigation.

## Security properties
- Passwords hashed with scrypt by Better Auth (stored in `accounts.password`).
- `role` is a server-only field (`input: false`): sign-up always creates a
  CITIZEN, even if the request body contains `"role": "ADMIN"` (tested).
- Display name validated server-side in a Better Auth `before` hook.
- Rate limits stored in Postgres (work across serverless instances):
  sign-in 5/min, sign-up 5/hour, other auth endpoints 100/min.
- Deactivated users (`users.deactivatedAt`) cannot create sessions and are
  treated as signed-out by `getCurrentUser`.
- `?next=` redirects only accept same-site relative paths (no open redirects).
- Better Auth's origin check rejects cross-site POSTs (CSRF).

## Roles
| Role | How it's granted | Can |
|---|---|---|
| CITIZEN | Self sign-up | Report, vote, comment, follow |
| OFFICIAL | Admin promotes + adds to a department | Review issues in their jurisdiction |
| ADMIN | Seed / another admin | Everything, incl. users, departments, categories, audit log |

## Demo accounts
`npm run db:seed` creates `citizen@civix.dev`, `official.pune@civix.dev`
(Pune → Road Department) and `admin@civix.dev`. Their password is public
(`src/lib/demo.ts`), so they are only added to a database on the same computer,
or anywhere when `DEMO_MODE="true"`. Never set that for a real site.

With demo mode on, `/demo` signs visitors in with one click. Strangers share
these accounts, so they can't change the password or name, end or list
sessions, or be handed over. Officials don't see the details of visitors who
registered with their own address.

## Known trade-off
With Next.js Cache Components, the dev server reports the session read as
"uncached data during navigation". We intentionally keep it uncached so role
changes and deactivation take effect on the very next request. Pages still
prerender a static shell and stream the signed-in parts. Revisit with
`"use cache: private"` if navigation latency becomes noticeable.

## Google and email codes
- **Google** (`GOOGLE_CLIENT_ID`) is an extra way in for citizens. It is only
  connected to an existing account whose email is confirmed. Official accounts
  always use a password, because they are handed over from person to person.
  Google's tokens and profile pictures are not stored.
- **Email codes** (`GMAIL_USER`) confirm new addresses and replace forgotten
  passwords (`src/server/auth/email-codes.ts`). There is one kind of code, and
  using it always SETS the password. So if an attacker registers someone else's
  address first, the real owner's password wins.
- A code has 6 digits, works for 10 minutes and 3 attempts, and is stored hashed.
  Each mailbox gets at most 5 per hour.
- Registering and "Forgot password" answer the same for every address, so they
  don't reveal who has an account. Officials are told to contact an admin.
- A production site refuses to start without email settings, except the demo.

## Deleting an account
- Citizens delete their own account on `/profile` (`src/server/services/account.ts`).
  They type their password; people who only use Google must have signed in within
  the last 10 minutes.
- The `users` row stays as an empty shell, because reports and comments need an
  author. Name, email, password, Google link, sessions, follows, notifications
  and upvotes are erased in one transaction.
- Official accounts can't be deleted this way: they belong to a position.
- `/privacy` describes what the code does. Update it when you store something new
  or send data to another company.

## Official and admin accounts

- Admins create them (`src/server/services/staff.ts`). An account belongs to a
  **position**, not a person, so it is handed over instead of deleted.
- Creating or handing over sets a random temporary password, shown once, and
  `users.mustChangePassword`. Until the user picks their own at
  `/change-password`, `session.ts` redirects every page there and refuses
  every action and API call.
- Handing over also ends all of the account's sessions and records who takes
  over in the audit log. Admins can't hand over their own account, so keep at
  least two.
