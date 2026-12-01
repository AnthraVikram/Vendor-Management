# HTTP API contract: VM-002

JSON over `/api`; every route needs an active session; all three roles may use them (spec §4). Archived projects and milestones refuse changes (FR-009, FR-010).

| Method and path | Purpose | Notes |
|---|---|---|
| `GET /projects/:projectId/board` | Board: milestones with status, progress, overdue, vendors and tasks; standalone tasks; project progress | New |
| `POST /projects/:projectId/milestones`, `PATCH /milestones/:id`, `POST /milestones/:id/archive`, `/restore` | Milestone lifecycle | New (FR-001 to FR-010) |
| `PUT /milestones/:id/responsibility` | Firm team, none, or one or more linked vendors | New (FR-004, FR-005) |
| `POST /projects/:projectId/tasks`, `PATCH /tasks/:id`, `POST /tasks/:id/archive`, `/restore` | Task lifecycle | New (FR-011 to FR-015) |
| `POST /tasks/:id/status` | Move a task; records the change and any automatic milestone change | New (FR-016, FR-022, FR-026, FR-028) |
| `GET /tasks/:id/history`, `GET /milestones/:id/history` | Status history | New |
| `POST /projects/:projectId/delays`, `POST /projects/:projectId/coordination-issues` | Record at project, milestone or task level | Changed: optional `milestoneId` or `taskId` |
| `GET/POST /projects/:projectId/schedules`, `PATCH /schedules/:id`, price routes | Schedules and pricing | Changed: `milestoneId` required for new and edited schedules |
| `GET /projects/:projectId/timeline` | Legacy timeline | Becomes read-only, for preserved legacy records |
| `POST /projects/:projectId/timeline-items`, `PATCH /timeline-items/:id`, progress routes | Legacy writes | Removed after migration; refused with a message pointing to the board |
| `DELETE /links/:id` | Link removal | Changed: also ends the vendor's milestone responsibility; no longer changes legacy timeline items (FR-007) |
