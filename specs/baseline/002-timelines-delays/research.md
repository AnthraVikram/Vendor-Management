# Research: VM-002 Timelines & Delays

## R-01 New tables beside legacy tables

- **Decision**: new `milestones` and `tasks` tables; the legacy `timeline_items` and its child tables stay unchanged and read-only. New rows keep a nullable `legacy_timeline_item_id` link.
- **Rationale**: SET-13 item 8 and DEC-23 require originals, history and attribution to be preserved exactly. Reshaping `timeline_items` in place would rewrite them.
- **Alternatives considered**: altering `timeline_items` into tasks (rewrites legacy records and their history).

## R-02 Legacy migration mapping (SET-13, DEC-23)

| Legacy record | Result |
|---|---|
| Activity with a vendor (not archived) | New milestone named after the activity (DEC-23.2), target date = old deadline, vendor responsibility moved to it; the activity becomes its task |
| Activity without a vendor (not archived) | Standalone task; old deadline kept only in the legacy record |
| Milestone (not archived) | Milestone with target date = old deadline (SET-13 item 5); planned date kept in the legacy record; with no tasks it shows Not Started and 0% (DEC-23.1) |
| Archived activity or milestone | Not converted; stays an archived legacy record (DEC-23.4) |
| Task status | Latest legacy progress update: Not Started, In Progress, Done; no update = Not Started (historical rule); anything else flagged |
| Schedule | Linked to the milestone created from its activity only on an explicit reference (none exists today) or a single unambiguous activity with the same project and vendor (DEC-23.3); otherwise kept and flagged |
| Progress updates, delays, issues, history | Unchanged. Each new task starts with one status entry marked as migrated legacy data (SET-13 item 8) |

## R-03 Derived status and its history

- **Decision**: milestone status is computed from its non-archived tasks on every read (FR-025, SET-19). Every change to a milestone's task set or task statuses (a status move, adding a task, archiving or restoring a task, or moving a task into or out of the milestone) also writes, in the same transaction, a milestone status change when the derived status changes, marked automatic with the triggering task and actor (FR-026, FR-028).
- **Rationale**: one rule for display; a permanent record of every automatic change, including those caused by archiving.

## R-03a History of milestone and task edits

- **Decision**: creating, editing, archiving and restoring a milestone or task, including target-date and responsibility changes, is recorded in the shared VM-001 history (VM-001-FR-064) with the project as target, the milestone or task identity, old and new values, actor and time (FR-062; PRD 5.4, "Preserve date and responsibility change history"). Technical choice: the project target and the existing `CREATED`, `EDITED`, `ARCHIVED` and `RESTORED` actions are reused, so the shared history needs no new target column for VM-002.
- **Rationale**: one history framework (VM-001-FR-064); earlier values stay readable instead of being overwritten.

## R-04 Delays and issues on the new levels

- **Decision**: add nullable `milestone_id` and `task_id` to `delays` and `coordination_issues`; at most one target besides the project. Legacy rows keep `timeline_item_id` and are shown on the task or milestone created from that item through the legacy link, without being rewritten.

## R-05 Board loading

- **Decision**: one board query returns milestones with task counts and tasks for the project; completed milestones may start collapsed (FR-024). Measure with 50 milestones and 500 tasks.

## R-06 Overdue and dates

- **Decision**: reuse `india-date.ts`; overdue = target date before today in IST and status not Completed (FR-033), computed on read (FR-038).
