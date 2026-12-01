# Data model: VM-002

New tables have `id`, `created_at`, `created_by`, `updated_at` and `updated_by`. Legacy timeline tables are unchanged.

## Milestone (new)

`project_id`, `name` (required), `description`, `target_date` (optional, date), `responsible_kind` (NONE, FIRM_TEAM, VENDORS), `archived`, `legacy_timeline_item_id` (nullable, unique). Status and progress are derived (FR-025, FR-029), never stored as editable values.

## MilestoneVendor (new)

`milestone_id`, `vendor_id`, `removed_at`, `removed_by`. One current row per milestone and vendor. A vendor needs a current project link when assigned (FR-005). Removing the link ends its rows (FR-007).

## Task (new)

`project_id`, `milestone_id` (nullable: standalone), `name`, `description`, `status` (NOT_STARTED, IN_PROGRESS, DONE; default NOT_STARTED), `archived`, `legacy_timeline_item_id` (nullable, unique). No dates (FR-008). No vendor column (FR-015).

## TaskStatusChange (new, append-only)

`task_id`, `old_status`, `new_status`, `source` (STAFF or MIGRATED), sequence. Never edited or deleted (FR-016, FR-017).

## MilestoneStatusChange (new, append-only)

`milestone_id`, `old_status`, `new_status`, `trigger_task_id`, `automatic` (always true; FR-028). Written whenever a task status move, or adding, archiving, restoring or moving a task, changes the derived status (FR-026, SET-19).

## Edit history (shared VM-001 history)

Milestone and task creation, edits (including target date and responsibility), archive and restore are recorded in `history_entries` with the project as target and the milestone or task identity and old and new values in the details (VM-001-FR-064, VM-002-FR-062). Technical choice; no new column in the shared history.

## Delay and CoordinationIssue (existing, changed)

Add nullable `milestone_id` and `task_id`. Check: at most one of `timeline_item_id` (legacy), `milestone_id`, `task_id`. Records stay append-only (FR-056, FR-059).

## WorkSchedule (existing, changed)

Add nullable `milestone_id`. Required by the API for new and edited schedules (FR-039, FR-041); legacy unmatched schedules keep it null (VM-002 §16.1 item 6). Prices and costing sheets unchanged (FR-046 to FR-052).

## LegacyReconciliationFlag (new)

`entity` (TIMELINE_ITEM, WORK_SCHEDULE, RESPONSIBILITY, STATUS), `entity_id`, `reason`. Written by the migration only; read-only; no in-app screen in the pilot, listed in the migration report (SET-13, DEC-23.3, DEC-33).

## Progress (derived)

Milestone status and progress count the milestone's non-archived tasks only; project progress counts the project's non-archived tasks, excluding tasks under an archived milestone (VM-002-FR-025, FR-029, FR-030; SET-18, SET-19). Archived records stay readable with their history.

## State transitions

Task: any status to any other, each recorded. Milestone: derived from its non-archived tasks (SET-19); no tasks or no non-archived tasks = Not Started; all Done (at least one) = Completed; any In Progress, or some Done and not all = In Progress (FR-025).
