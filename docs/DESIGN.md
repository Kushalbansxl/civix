# Design system

Built on shadcn/ui (Radix, "nova" preset), Tailwind CSS 4 and Lucide icons.
Tokens live in `src/app/globals.css`.

## Colour rules
| Token | Use |
|---|---|
| `primary` / `brand` (deep navy) | Primary actions, brand surfaces |
| `highlight` (teal) | Small accents on navy surfaces |
| `background` (off-white) / `surface` (white) | Page canvas / cards and panels |
| `sidebar-*` (navy) | Government dashboard sidebar |
| `priority-red` / `priority-yellow` / `priority-green` | **Priority alerts only** |

Red, yellow and green are reserved for priority. Statuses use slate, blue,
indigo, violet, teal, zinc and fuchsia, and always show an icon and a label so
meaning never depends on colour alone.

## Status & priority
`src/lib/issues/display.ts` is the single source for labels, descriptions,
icons and colours (`STATUS_META`, `PRIORITY_META`, `UNASSESSED_PRIORITY`).
Use `<StatusBadge>` and `<PriorityBadge>`; never hand-style a status.

## Shared components
| Component | Path |
|---|---|
| `PageHeader` | title + description + actions, responsive |
| `EmptyState` | every empty list/table/panel |
| `ErrorState` / `RouteError` | error boundaries (`error.tsx` per section) |
| `TextField` | label + input + description + error, accessible |
| `SiteShell` | header + footer for citizen-facing pages |
| `AdminSidebar` | role-filtered dashboard navigation |

## Layouts
- `(public)` and `(citizen)` → `SiteShell` (sticky header, mobile sheet menu, footer).
- `admin` → collapsible navy sidebar (drawer on mobile) + top bar.
- `(auth)` → split screen with brand panel.

## Copy rules
- No invented statistics or testimonials.
- Never imply a report is an official government complaint (footer disclaimer).
- Example content is labelled "Example".
