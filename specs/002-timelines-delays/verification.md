# Verification: VM-002 Timelines & Delays

Implementation baseline: the approved specification, plan and tasks in this folder; decisions SET-13, SET-17 to SET-19, SET-23, SET-26, SET-28, SET-29 and SET-30 and DEC-23 and DEC-33 in [decisions.md](../decisions.md); approved mock-ups A to G (T035, [canvas](https://claude.ai/artifact/8xnEWanovkNy8XLi9dYUxD)). Every automated test below runs on the guarded embedded test database only; no development or pilot database was used, migrated, reset or seeded.

## Acceptance scenarios (T001)

| Scenario | Test |
|---|---|
| US1-1 to US1-6 milestones: create on the board, optional fields, empty = Not Started 0%, edit, archive, restore, archived refuses changes | `api/tests/api/milestones.test.ts`; board placement `web/tests/board.test.tsx`, `web/tests/project-board.test.tsx` |
| US1-7, US1-8 one or several vendors, linked vendors only | `api/tests/api/milestone-responsibility.test.ts` |
| US2-1 to US2-9 tasks: under a milestone or standalone, Not Started, no dates, milestone responsibility shown, Firm team for standalone, no direct vendor, edit, archive, restore | `api/tests/api/tasks.test.ts`; standalone card `web/tests/board.test.tsx` |
| US3-1 Board is the default view | `web/tests/project-tabs.test.tsx`; `web/e2e/board.e2e.ts` |
| US3-2 to US3-4 (amended by SET-29, SET-30) milestone cards in derived-status columns; tasks in Not Started, In Progress and Done groups inside the card | `web/tests/board.test.tsx`; `web/e2e/board.e2e.ts` |
| US3-5, US3-6 drag-and-drop updates the status | `web/tests/board.test.tsx`; `web/e2e/board.e2e.ts` (drag between groups) |
| US3-7 permanent history with actor and time | `api/tests/api/task-status.test.ts` |
| US3-8 failed update keeps the status with a clear message | `web/tests/board.test.tsx`, `web/tests/project-board.test.tsx`, `web/e2e/board.e2e.ts` |
| US3-9 accessible alternative (Move menu, keyboard and touch) | `web/tests/board.test.tsx`; `web/e2e/board.e2e.ts` (keyboard; touch at 375 px) |
| US3-10 standalone tasks in their own card | `web/tests/board.test.tsx`; `web/e2e/board.e2e.ts` |
| US3-11 tasks open and close inside a card; a linked milestone opens | `web/tests/board.test.tsx` |
| US3-12 usable with many milestones and tasks | `api/tests/api/performance.test.ts` (R-05); phone columns `web/e2e/board.e2e.ts` |
| US4-1 to US4-9 automatic status, 40% and 100%, reopening, new task reopens, automatic history with the triggering task | `api/tests/unit/milestone-status.test.ts`, `api/tests/api/milestone-progress.test.ts`, `api/tests/api/task-status.test.ts` |
| US5-1 to US5-7 project progress over every non-archived task, 0% when empty, never entered | `api/tests/unit/milestone-status.test.ts`, `api/tests/api/milestone-progress.test.ts`; side column `web/tests/project-tabs.test.tsx`; "All tasks done" `web/e2e/board.e2e.ts` |
| US6-1 to US6-8 target dates, overdue in IST with days, Completed never overdue, no task flags, incomplete tasks of an overdue milestone | `api/tests/unit/milestone-overdue.test.ts`, `api/tests/api/milestone-overdue.test.ts` |
| US7-1 to US7-5 List and timeline view by target month, undated last, archived readable, no duplicate records | `web/tests/project-board.test.tsx`; `web/e2e/board.e2e.ts`; ordering `api/tests/api/task-status.test.ts` |
| US8-1 to US8-8 vendor responsibility, linked only, archived marker, link removal clears only that vendor, history | `api/tests/api/milestone-responsibility.test.ts`; `api/tests/api/assignments.test.ts`, `api/tests/api/links.test.ts` |
| US9-1 to US9-10 milestone schedules, several vendors, validation, cross-project overlap, touching times, different vendors, independent of task status | `api/tests/api/schedules.test.ts`; `api/tests/unit/overlap.test.ts`; `web/tests/schedule-form.test.tsx` |
| US10-1 to US10-9 pricing (T024, below) | `api/tests/api/pricing.test.ts`; `api/tests/unit/price.test.ts`; `api/tests/unit/document-content.test.ts` |
| US11-1 to US11-8 delays at three levels, reason, author and time, never edited, no category or day count | `api/tests/api/delays-issues.test.ts` |
| US12-1 to US12-8 coordination issues at three levels, optional linked vendors, no vendor note | `api/tests/api/delays-issues.test.ts` |
| SET-28 to SET-30 earlier timeline records on both views, collapsed, read-only, linked to what they became | `web/tests/project-board.test.tsx`; `web/e2e/board.e2e.ts`; `api/tests/api/timeline-items.test.ts` |
| Spec section 4: every action for all three roles; signed-out and revoked refused | `api/tests/api/milestones.test.ts`, `tasks.test.ts`, `delays-issues.test.ts`, `timeline-items.test.ts` |
| FR-062 actor and time on every change, with old and new values | `api/tests/api/milestones.test.ts`, `tasks.test.ts`, `milestone-responsibility.test.ts`, `schedules.test.ts` (FR-045) |
| Append-only status history; milestones, tasks and responsibility never deleted | `api/tests/unit/append-only.test.ts` (source scan) and database checks in the T002 migration |

Spec section 11 is covered by the rows above; each item there names a scenario in this table.

## Legacy migration (T027, T028; SET-13, DEC-23)

`api/tests/api/timeline-migration.test.ts` runs the migration's own SQL against seeded legacy rows: one test per SET-13 item 1 to 8, DEC-23.1 to DEC-23.4, a second run that changes nothing, and the board after migration (12 tests). The migration is additive: it never updates or deletes a legacy record or its history; the only change to an existing row is linking a schedule that matches exactly one activity.

**T030 rehearsal: done 2026-12-03** on a temporary copy of the development database, with the Product Owner's approval: both migrations applied without error, 11 legacy items converted, 1 schedule flagged, a second run changed nothing, and the original development database was verified unchanged. See [migration-report.md](migration-report.md). `scripts/held-migrations.json` holds both VM-002 migrations, so `npm run dev` refuses to start rather than apply them to the development database.

## Pricing (T024)

FR-046 to FR-053 checked against `api/tests/api/pricing.test.ts`: price or costing sheet per schedule, never both (scenario test, the simultaneous-arrival test and `price.test.ts`); earlier prices and files kept with person and date; at most 10 MB and content checked (`document-content.test.ts`); signed-out access refused; pricing not copied to vendor rates; and, added for VM-002, no purchase order, payment, quotation or other client financial record and no change to the vendor-project link (FR-046, FR-053).

## Superseded tests replaced (T031; named for the pull request)

Each replacement is required by an approved VM-002 requirement; the replaced assertions' read-side checks are kept wherever they still apply.

| File | Replaced | Because | Replacement |
|---|---|---|---|
| `api/tests/api/timeline-items.test.ts` | "saves milestones and activities", "refuses an unlinked vendor and an archived vendor as responsible", "names every field problem in one response", "keeps every earlier date and responsible party readable" (write half), "archives and restores an item", "refuses every timeline write on an archived project", "keeps a responsible vendor archived later" (write half), "never creates, changes, or removes a work schedule", "lets the Accountant change timeline data", "refuses a vendor whose only assignment was removed" (timeline half), "marks only open items" (written through the API) | Legacy timeline is read-only (T029, contract) | Read-side checks on seeded legacy data; every legacy write refused with 410 for every role, changing nothing |
| `api/tests/api/progress.test.ts` | every progress-update write test | Task status moves replace progress updates (FR-016, T029) | Seeded legacy updates readable; writes refused; `task-status.test.ts` |
| `api/tests/api/flags.test.ts` | "follows deadline changes and new updates" (write half), "does not let anyone set or clear a flag" (400 became 410) | Legacy items cannot be changed (T029) | The same flags followed on stored data; every write refused |
| `api/tests/api/delays-issues.test.ts` | attaching a new delay or issue to a legacy item, its "another project's item" and "archived item" refusals, "keeps a delay readable after the deadline changes" | Delays and issues attach to milestones and tasks (FR-054, FR-057, research R-04) | Three-level recording, milestone and task refusals, legacy records shown on what they became |
| `api/tests/api/links.test.ts` | "clears the responsible vendor on that project only", "also clears it on an archived project" | Link removal ends milestone responsibility and leaves legacy items unchanged (FR-007, 16.1 item 8) | Every legacy record and its history unchanged after removal, also on an archived project |
| `api/tests/api/assignments.test.ts` | `cleared_timeline_item_ids` in the removal answer | Field renamed `cleared_milestone_ids` (T021) | The cleared milestone returned; the legacy item unchanged |
| `api/tests/api/schedules.test.ts`, `pricing.test.ts`, `links.test.ts` | none; schedule requests gain the now-required milestone | FR-039, FR-041 | Assertions unchanged |
| `web/tests/board.test.tsx` | VM-005 T010 "shows the three status columns with counts", "follows the milestones with the same columns" | SET-30 supersedes VM-005-FR-033, FR-037 for this board | Milestone columns by derived status, task groups in the card, standalone card with lanes; keyboard, failure and drag checks kept |
| `web/tests/project-tabs.test.tsx` | Overview first, Timeline tab, the legacy side card figures | FR-018 (Board first), SET-28 to SET-30 | Board first and default, old links open the List and timeline view, the new side column |
| `web/tests/project-overview.test.tsx` | the per-item marker and empty state of the Timeline tab | The Timeline tab became the read-only earlier records (T019, T029) | The Overview's after-completion count; the empty Board with its add form |
| `web/tests/timeline-form.test.tsx`, `progress-form.test.tsx`, `project-timeline-focus.test.tsx` | deleted with `web/src/pages/project-timeline.tsx` | Legacy writes removed (T029); the view is replaced (T019) | `web/tests/project-board.test.tsx` (forms, earlier records, opening at a legacy record) |

The Missing update list, its `MISSING_UPDATE` flag and their tests stay until VM-004 removes them (VM-004 T014, T021). Until VM-004 moves them to milestones, the projects list, dashboard and vendor assignment statuses keep reading the frozen legacy timeline (interim, accepted under SET-23).

## Results (T032, T033)

| Check | Result |
|---|---|
| API tests (embedded guarded test database) | 102 files, 757 passed |
| Web tests | 54 files, 446 passed, 1 skipped (unchanged skip) |
| Script tests | 44 passed |
| Lint, typecheck (API, web) | clean |
| Web production build | built |
| Browser checks (`npm run e2e`) | 168 passed, capture runs skipped by design; board journeys in `web/e2e/board.e2e.ts` (T014) |
| Board at 50 milestones and 500 tasks (R-05, recommendation 2 s) | median 20 ms, slowest 27 ms |

`/speckit-converge` (T033) found three partial gaps and appended T038 to T040: price, costing-sheet and schedule-archive changes were not refused on an archived project (FR-061); archived standalone tasks had no place on screen (FR-011); an archived responsible vendor was not marked by name (FR-006). All three are done with tests. `graphify update .` was run after the code changes.

Browser runs note: on Windows the production build must start from a working directory whose drive letter matches the one Node resolves (for example `C:\...`); a lower-case `c:\...` start bundles React twice and the app does not render. This affects only how a local shell starts the build, not the code; CI and an ordinary terminal are unaffected.

## Side-by-side review (T036, T037)

Captures in `visual/`, taken with VM-005's capture (`CAPTURE_ONLY=123028,123103,vm002`) at 1150, 1280 and 390 pixels, beside the approved mock-ups A to G and screenshots 123028 and 123103:

| Capture | Compared with |
|---|---|
| `vm002-E-board-tasks-open-*` | mock-up E (desktop Board, a card's tasks open); at 390, mock-up F |
| `vm002-G-board-in-progress-*` | mock-up G (phone, swiped to In Progress, tasks open) |
| `vm002-A-list-and-timeline-*` | mock-ups A and C (List and timeline, earlier records collapsed) |
| `vm002-B-earlier-records-open-*` | mock-ups B and D (earlier records open) |
| `123028-project-*`, `123103-client-finance-*` | screenshots 123028 and 123103 (project header, tabs and two-column body) |

Differences from the mock-ups, for the Product Owner's decision (none is approved by being listed here):

1. The header keeps the existing Archive project button where the mock-ups show Edit project; Edit project stays on the Overview tab.
2. Add milestone sits beside Add task in the board toolbar, not in the page header (FR-001 needs a way to add a milestone; the mock-ups show only Add task). On phones the two buttons take a row under the view switch.
3. The tab is named Client finance, as VM-005 approved, where the mock-ups say Finance.
4. Below the board: a "Delays and coordination issues" card (FR-054 to FR-060, spec 7.9) and, when there are any, "Archived standalone tasks" (FR-011). Opening a milestone or task shows a panel with its details, edit, responsibility, status history and its delays and issues.

**Signed off (T037): Product Owner, 2026-12-03.** The screens were approved from the side-by-side review (https://claude.ai/artifact/QFB3F8RYiFCvaV8ezUYoQv), and all four differences above were accepted as approved.
