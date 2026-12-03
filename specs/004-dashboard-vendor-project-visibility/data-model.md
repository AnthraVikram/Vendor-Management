# Data model: VM-004

No new table or column. Existing tables are kept, never deleted from (FR-028).

## Owned tables (existing)

- **VendorProjectLink**: role, scope, note; `removed_at` and `removed_by` make a past link (FR-001 to FR-005).
- **ProjectSection**: name, position, description, notes, removal (FR-008 to FR-010).
- **SectionAssignment**: vendor, role in section, removal (FR-012 to FR-014).

## Read from other modules

Milestones, tasks, milestone vendors, schedules, delays and coordination issues (VM-002); projects, vendors, completion date and history (VM-001); money figures (VM-006).

## Derived values (not stored)

| Value | Rule |
|---|---|
| Assignment status | FR-011, from the vendor's non-archived milestones on the project |
| Progress | VM-002-FR-030 via FR-016 |
| Health | FR-017 |
| Overview and directory figures | FR-018, FR-031 |
| Dashboard groups and attention list | FR-019 to FR-022 |

## Paging cursor (added 2026-12-03, FR-034; not stored)

An opaque base64url JSON value returned as `next_cursor` and sent back as `cursor`: the feed name, the `as_of` time of the first page, and the last row's sort key (`created_at`, `kind` and `id` for delays and issues; `created_at` and `id` for activity; `updated_at`, `name` and `id` for recently updated projects). Validated on every request; never stored. No table, column or index is added.
