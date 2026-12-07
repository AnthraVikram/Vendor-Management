# HTTP API contract: VM-004

JSON over `/api`; active session required; all three roles (FR-015). Money amounts are withheld by the server under VM-006 (FR-025).

| Method and path | Purpose | Notes |
|---|---|---|
| `GET /dashboard`, `/dashboard/overview`, `/dashboard/summary` | Dashboard | Changed: milestone groups, filters and sorting (FR-019, FR-020); attention list (FR-022); Missing update removed. Amended 2026-12-03: recent delays and issues, `recently_updated` and `recent_activity` move to the feeds below; `after_completion_count` leaves `GET /projects/:id` (SET-31) |
| `GET /dashboard/feeds/delays-issues?cursor=` | Bottom panel 1 (FR-021, FR-034) | New 2026-12-03. `{ items, next_cursor }`, 10 per page, newest first, `next_cursor` null at the end |
| `GET /dashboard/feeds/activity?cursor=` | Bottom panel 2 (FR-026, FR-034) | New 2026-12-03. Same shape; financial entries only for roles VM-006 allows, never with amounts (VM-006-FR-037) |
| `GET /dashboard/feeds/recently-updated?cursor=` | Bottom panel 3 (FR-026, FR-034) | New 2026-12-03. Same shape; one row per active project with its latest change time. SET-33: each row also carries `progress` (`done`, `total`, `percent`, VM-002's figure) and `health` (FR-017), the same values `GET /projects/:id` returns |
| `GET /projects`, `GET /projects/:id` | Directory and overview figures | Changed: VM-002 progress, overdue milestones, earliest open target date (FR-016, FR-018, FR-031) |
| `GET /vendors/:id` | Vendor profile links | Changed: assignment status and responsible milestones (FR-006, FR-011) |
| Link routes (create, edit, remove) | Project links | Removal: clears milestone responsibility (FR-003; changed in VM-002, T021); otherwise unchanged |
| Section and section-assignment routes | Sections | Unchanged |

## Feed paging (added 2026-12-03)

- `cursor` is optional and opaque; omit it for the first page. A cursor that does not decode, belongs to another feed or fails validation is refused with 400 and the reason.
- Pages are keyset pages bounded by the first page's `as_of` time (data-model, Paging cursor): following `next_cursor` to null returns every record exactly once.
- A failed page changes nothing on the server; the client retries with the same cursor.

## Added during implementation (2026-12-07)

- `GET /dashboard/overview` also returns `health`: the number of non-archived projects with each FR-017 health (`ONGOING`, `DELAYED`, `COMPLETED`), for the Portfolio health bar (FR-035).
- `GET /projects` accepts `health=ONGOING|DELAYED|COMPLETED`, so each part of the health bar opens the projects it counts (SC-001). Any other value is a 400.
- Delays and coordination issues have no open or resolved state in VM-002 (append-only records), so feed rows carry none; the Open/Resolved pills on the illustrative T024 mock-ups are not built.
