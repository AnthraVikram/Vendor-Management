# Migration rehearsal report: VM-002 (T030)

**Date**: 2026-12-03. **Approved by**: Product Owner (2026-12-03), for a temporary copy of the development database only.
**Migrations rehearsed**: `20261203120000_milestones_tasks` (additive schema) and `20261203120100_legacy_timeline_to_milestones` (legacy timeline conversion; SET-13, DEC-23).
**Result**: both applied without error to the copy. The development database was not migrated and is unchanged.

## How the copy was made and kept apart

1. The original development database (`vendor` on the local Docker server) was fingerprinted inside read-only transactions: row count and a content hash of every one of its 45 tables, and its migration history (9 applied).
2. A new, empty database `vendor_vm002_rehearsal` was created on the same server and filled by `pg_dump` of the original piped straight into it. `pg_dump` only reads; no dump file was written and no existing backup was touched.
3. The copy matched the original exactly: all 45 tables, row counts and content hashes.
4. Isolation was checked before migrating: the copy is a separate database (oid 44004; the original is 16384), and Prisma reported `Datasource "db": PostgreSQL database "vendor_vm002_rehearsal"` with only the two VM-002 migrations pending. `DATABASE_URL` was set to the copy for that one command; the development launcher was not used.
5. After the rehearsal the original was fingerprinted again: **identical in all 45 tables**, still 9 migrations, no VM-002 table. No production system was accessed.

## Legacy records

| Legacy timeline items | Count | Result |
|---|---|---|
| Milestones, no responsible party | 1 | Milestone, no responsible party |
| Milestones, Firm team | 1 | Milestone, Firm team |
| Milestones, one vendor | 1 | Milestone with that vendor |
| Activities with a vendor | 5 | 5 new milestones named after them, each with its vendor and the activity as its task |
| Activities with no responsible party | 2 | 2 standalone tasks |
| Activities, Firm team | 1 | 1 standalone task |
| Archived items | 0 | (none in this data; would stay archived legacy records, DEC-23.4) |
| **Total** | **11** | 11 converted, 0 active items left unconverted |

**Created**: 8 milestones (3 from legacy milestones, 5 from vendor activities; 6 with vendors, 1 Firm team, 1 no responsible party), 6 milestone vendor assignments, 8 tasks (5 in milestones, 3 standalone), 8 task status entries marked MIGRATED (one per task, no earlier status), 0 milestone status changes. Each new milestone's target date is the legacy deadline.

**Task statuses from the latest legacy update**: 3 Not Started, 3 In Progress, 2 Done (an item with no update is Not Started).

| Project | Legacy record | Now on the board as | Task status | Responsible |
|---|---|---|---|---|
| Hill Villa | Exterior painting (activity) | Milestone Exterior painting › task | Done | Iyer Painters |
| Hill Villa | Final electrical inspection (milestone) | Milestone, no tasks | Not Started, 0% (legacy Done kept in the legacy record, DEC-23.1) | Rao Electrical |
| Lake House | Demolition (activity) | Standalone task | Done | Firm team |
| Lake House | Kitchen joinery (activity) | Milestone Kitchen joinery › task | In Progress | Mehta Carpentry |
| Lake House | Site measurement sign-off (milestone) | Milestone, no tasks | Not Started, 0% | Firm team |
| Lake House | Client walkthrough (milestone) | Milestone, no tasks | Not Started, 0% | No responsible party |
| Lake House | Bathroom plumbing (activity) | Milestone Bathroom plumbing › task | In Progress | Patel Plumbing Works |
| Lake House | Material selection (activity) | Standalone task | Not Started | Firm team |
| Lake House | Ceiling wiring (activity) | Standalone task | In Progress | Firm team |
| Lake House | Lighting layout (activity) | Milestone Lighting layout › task | Not Started | Rao Electrical |
| Riverside Clinic | Clinic false ceiling (activity) | Milestone Clinic false ceiling › task | Not Started | Khan Ceiling Systems |

Derived milestone status after migration: 1 Completed (Exterior painting), 2 In Progress (Kitchen joinery, Bathroom plumbing), 5 Not Started (three empty legacy milestones and two with an unstarted task).

**Preserved exactly**: every pre-existing table (44 data tables: projects, vendors, links, legacy timeline items, progress updates, date and responsibility changes, delays, coordination issues, history, schedules, prices, costing sheets, client finance, staff and the rest) has the same rows and values in its original columns after the migration. The only other change is two new rows in Prisma's migration history.

## Schedules and reconciliation flags

| Schedules | Count |
|---|---|
| Linked to the milestone made from their one matching activity | 2 |
| Kept without a milestone and flagged | 1 |

| Flag | Record | Reason |
|---|---|---|
| WORK_SCHEDULE | Studio Fit-out · Wardrobes (Mehta Carpentry, 3 Nov 2026) | No activity on this project names this vendor, so the schedule could not be linked to a milestone. Kept, with its price, readable; it needs a milestone before it can next be edited. |

No responsibility or status flags: every responsible vendor still had a current project link, and every legacy status mapped directly.

## Safe to run again

The conversion was run a second time on the copy: milestones, milestone vendors, tasks, task and milestone status changes, flags, schedules, legacy items, delays and issues were all unchanged (10 tables, row counts and content hashes).

## Errors

None.

## Points for the Product Owner

1. Three legacy milestones become empty milestones showing Not Started, 0%, including Final electrical inspection, which was Done in the legacy timeline. This is DEC-23.1: the legacy Done stays in the earlier record, and no artificial task is created.
2. One schedule (Studio Fit-out · Wardrobes) needs a milestone chosen by staff before its next edit.

## Development database migration (2026-12-03)

Approved by the Product Owner on 2026-12-03 after this rehearsal and [dev-migration-plan.md](dev-migration-plan.md); both reconciliation outcomes above were accepted. Run on the local development database only (`vendor`, `localhost:5432`); production and the pilot were not touched. Evidence: the `rehearsal-evidence/step*` files.

| Step | Result |
|---|---|
| 1 Stop the development servers | The `npm run dev` process tree (9 node processes) stopped; 0 connections to `vendor` |
| 2 Fingerprint | Identical to the rehearsal baseline in all 45 tables: no data changed since the rehearsal |
| 3 Backup | `C:\Users\ASUS\vendor-db-backups\vendor-pre-vm002-20261203-005709.dump` (custom format, 195,130 bytes, SHA-256 `17b6f9b2a46063ab3f059215545e6128b02db957cd38a371b67bd720ae390099`); new folder, nothing overwritten |
| 4 Backup verified | `pg_restore --list` read 45 tables of data; restored into `vendor_backup_check_vm002`, identical to step 2 in all 45 tables |
| 5 Hold released | `scripts/held-migrations.json` emptied; its test updated; target confirmed as `localhost:5432/vendor` |
| 6 Migrate | `prisma migrate deploy`: both migrations applied, no error |
| 7 Prisma client | Regenerated |
| 8 Checks | `prisma migrate status`: 11 migrations, schema up to date. Every pre-existing table equals the verified backup in its original columns (44 data tables; `_prisma_migrations` gained its 2 rows). Every count, conversion, derived status and the one flag equal the rehearsal exactly |
| 9 Restart and smoke test | `npm run dev` started (no pending migrations; API listening, web ready; a signed-out request refused), then stopped so the Product Owner restarts it in their own terminal. The application's board and earlier-records code read all four projects correctly; every earlier record links to what it became; the Wardrobes schedule has no milestone and keeps its price |

Downtime: about 6 minutes, from stopping the servers to the start check.

Expected under the rules, for the Product Owner's attention: Final electrical inspection (Hill Villa) is Not Started with a target date of 15 Oct 2026, so it also shows 49 days overdue (FR-033). Four Lake House milestones and Clinic false ceiling show as overdue for the same reason.

Kept until the Product Owner authorises removal: `vendor_vm002_rehearsal`, `vendor_backup_check_vm002` and the backup file.

## Still to do (separate approval)

Applying the migrations to the development database is done (above). Remaining: the commit and pull request, and any removal of the rehearsal and check databases, each on the Product Owner's approval.
