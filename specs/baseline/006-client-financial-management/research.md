# Research: VM-006 Client Financial Management

## R-01 Document amount confirmation (FR-049)

- **Decision**: approval and verification requests name the document being confirmed, either an attachment already on the record or a project document supplied with the request, plus the confirmation. When the document is supplied with the request (a purchase order entered and verified on entry by a reviewer, or a Quotation document supplied with the approval itself, as the spec's edge cases allow), the server attaches it under VM-006-FR-038 and FR-039 in the same transaction. The server checks the document type (Quotation or Purchase order) and the reviewer's confirmation, then saves the attachment where needed, the confirmation row and the approval, verification or verified entry in one transaction; if any part fails, nothing is saved. A stated mismatch or a missing confirmation refuses the whole action. No OCR or automatic matching.
- **Rationale**: the spec requires a manual, recorded confirmation saved together with the action.

## R-02 Restricted database account (FR-047)

- **Decision**: a script creates an application role that can read and insert on application tables, and update or delete only on an explicit allowlist. Every table not on the list is default-deny for update and delete, including every financial record, decision, cancellation, reversal, attachment and attachment-removal record, the confirmation table, `history_entries`, and all append-only tables of other modules. Migrations and tests keep their own accounts; test database guards are unchanged.
- **Allowlist (technical, derived from the update and delete calls in the code on 2026-12-01 and the VM-001 and VM-002 plans)**:

  | Table | Right | Why |
  |---|---|---|
  | `staff_users` | update | profile, contacts, role, revoke, restore, password, forced-change mark (VM-001) |
  | `sessions` | update | sign-out and session invalidation |
  | `staff_invitations`, `otp_challenges` | update | invitation status, attempts, sends, consumption (VM-001, new) |
  | `vendors` | update | vendor edit, archive, restore |
  | `vendor_categories`, `vendor_locations`, `vendor_services`, `vendor_materials`, `vendor_rates` | delete | replaced as a set when a vendor is edited (existing behaviour) |
  | `projects` | update | project edit, archive, restore |
  | `vendor_project_links`, `project_sections`, `section_assignments` | update | ending, reordering, removing (VM-004) |
  | `work_schedules`, `costing_sheet_files` | update | schedule edit and archive; sheet archive (VM-002) |
  | `documents` | update | archive and restore (VM-003) |
  | `vendor_import_previews` | update | clearing cell values (VM-003-FR-007) |
  | `milestones`, `milestone_vendors`, `tasks` | update | edits, archive, ending responsibility, current status (VM-002, new) |

  The legacy `timeline_items` table is not on the list: after VM-002's migration the application only reads it (VM-002 contract). A test compares the list with the role's rights so that a new table stays default-deny until it is added deliberately.
- **Rationale**: a database-level guarantee without triggers; the code already performs no update or delete on these tables.
- **Alternatives considered**: database triggers (more moving parts; harder to test).

- **Script and legacy table (approved 2026-12-01)**: the script is `api/scripts/restricted-role.sql`, applied after migrations with `prisma db execute --file` using the migration credentials. `timeline_items` stays default-deny because VM-002 T021 removes the only update to it (link removal).

## R-03 Superseded approval list (FR-031)

- **Decision**: computed on read. Submitted orders whose approval is superseded leave "Awaiting verification" and appear under the plain heading "Needs closing: approval superseded" with the existing label.

## R-04 Figures

- **Decision**: unchanged formulas (spec Calculations), exact decimals, "Not available" with the reason before any approval.
