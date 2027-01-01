# API reference

All endpoints return JSON. Errors share one shape:

```json
{ "error": { "code": "BAD_REQUEST", "message": "Human-readable, safe to show", "details": {} } }
```

| Status | `code` | When |
|---|---|---|
| 400 | `BAD_REQUEST` | Malformed input (e.g. not an image) |
| 401 | `UNAUTHORIZED` | Not signed in |
| 403 | `FORBIDDEN` | Signed in, but the role lacks permission |
| 422 | `VALIDATION_FAILED` | Field errors in `details` (Zod `fieldErrors`) |
| 429 | `RATE_LIMITED` | Too many requests; `Retry-After` header set |
| 502 | `GEOCODER_UNAVAILABLE` | Upstream geocoder failed |
| 500 | `INTERNAL_ERROR` | Unexpected; details are logged server-side only |

## Auth — `/api/auth/*`
Provided by Better Auth: `POST /sign-up/email`, `POST /sign-in/email`,
`POST /sign-out`, `GET /get-session`. See [AUTH.md](AUTH.md).

## Uploads

### `POST /api/uploads` — upload one report photo
- Auth: any signed-in user with `issue:create`. Rate limit: 40/hour.
- Body: `multipart/form-data`, field `file`. Max 4 MB. Type is detected from
  the file bytes; only JPEG, PNG and WEBP are accepted.
- `201` → `{ token, url, width, height, bytes }`. `token` is a signed, 24-hour
  reference to this upload, owned by the uploader.

### `DELETE /api/uploads` — discard an unused photo
- Body: `{ "token": "..." }` (must be the caller's own token). `204` on success.

### `GET /api/uploads/{folder}/{file}`
Serves files for the **local** storage driver only (404 when using Cloudinary).

## Geocoding
Both require `issue:create` and share a 60/minute rate limit. Results are cached.

### `GET /api/geocode/reverse?lat={lat}&lng={lng}`
`200` → `{ "address": { address, locality, city, state, postcode } | null }`

### `GET /api/geocode/search?q={query}` (3–200 chars)
`200` → `{ "results": [{ label, latitude, longitude }] }` (max 5)

## Server actions

### `submitReport(input)` — `src/app/(citizen)/report/actions.ts`
Creates a road issue. Input (validated by `createIssueSchema`):

| Field | Rules |
|---|---|
| `title` | 8–120 chars |
| `description` | 20–2000 chars |
| `categoryId` | an active category |
| `remarks` | optional, ≤ 1000 |
| `latitude`, `longitude` | required, valid range |
| `address`, `landmark`, `locality` | optional |
| `city` | required, 2–120 chars (used to route to a jurisdiction) |
| `imageTokens` | 1–5 upload tokens owned by the caller |

Rate limit: 10 reports/hour. Returns `{ ok: true, data: { id, referenceNumber } }`
or `{ ok: false, error, fieldErrors? }`. In one transaction it creates the
issue, its photos, the first status-timeline entry and the reporter's follow.

## Notifications

### `GET /api/notifications/unread-count` — for the header bell
- Auth: any signed-in user with `issue:engage`. Counts only the caller's own.
- `200` → `{ count }`. Never cached.

## Map

### `GET /api/issues/map?north=&south=&east=&west=` — pins for the visible area
- Auth: none. Returns only verified reports that still need repair.
- `200` → `{ pins, truncated }`. At most 500 pins, most urgent first;
  `truncated` is true when more exist.

## Demo site

### `GET /api/cron/reset-demo` — nightly reset, called by Vercel Cron
Needs `Authorization: Bearer <CRON_SECRET>`, otherwise `401`. Deletes everything
and adds the demo data again, in one transaction. Answers `403` and deletes
nothing unless `DEMO_MODE` is on **and** the shared demo admin exists.
