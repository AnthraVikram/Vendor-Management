# HTTP API contract: VM-003

JSON over `/api` (uploads as multipart); active session required. No route changes in this module.

| Area | Routes | Notes |
|---|---|---|
| Vendor import | template download, preview upload, preview view, confirm, cancel, import history | Unchanged (FR-001 to FR-010) |
| Documents | `POST /vendors/:id/documents`, `POST /projects/:id/documents`, `GET` lists, file download, `POST /documents/:id/archive`, `/restore` | Unchanged; no delete route (FR-012 to FR-016, FR-024) |
| Client advances | advance list and older advance-only entry (reviewers); receipt entry through VM-006 | Unchanged; rules from VM-006 (FR-017 to FR-020) |

The retention start is internal (no route).
