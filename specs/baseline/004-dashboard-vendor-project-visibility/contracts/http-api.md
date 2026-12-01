# HTTP API contract: VM-004

JSON over `/api`; active session required; all three roles (FR-015). Money amounts are withheld by the server under VM-006 (FR-025).

| Method and path | Purpose | Notes |
|---|---|---|
| `GET /dashboard`, `/dashboard/overview`, `/dashboard/summary` | Dashboard | Changed: milestone groups, filters and sorting (FR-019, FR-020); attention list (FR-022); recent delays and issues (FR-021); recent-changes feed (FR-026); Missing update removed |
| `GET /projects`, `GET /projects/:id` | Directory and overview figures | Changed: VM-002 progress, overdue milestones, earliest open target date (FR-016, FR-018, FR-031) |
| `GET /vendors/:id` | Vendor profile links | Changed: assignment status and responsible milestones (FR-006, FR-011) |
| Link routes (create, edit, remove) | Project links | Removal: clears milestone responsibility (FR-003; changed in VM-002, T021); otherwise unchanged |
| Section and section-assignment routes | Sections | Unchanged |
