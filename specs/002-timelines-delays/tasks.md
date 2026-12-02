---
description: "Task list for VM-002 Timelines & Delays"
---

# Tasks: VM-002 Timelines & Delays

**Input**: `specs/002-timelines-delays/` — [spec.md](spec.md) (approved v1.0, with SET-18 and SET-19), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/http-api.md](contracts/http-api.md), [quickstart.md](quickstart.md). Governing: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20.

**Tests**: required (constitution V); business-rule tests first; guarded test database only.

**Order**: roadmap stage 5, after VM-001 and the VM-005 pull request (its board components, SET-17); before VM-004's milestone views.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [X] T001 Create `specs/002-timelines-delays/verification.md` mapping every acceptance scenario (US-01 to US-12) and spec §11 item to a test; list existing timeline, schedule, pricing, delay and progress tests and mark those superseded

---

## Phase 2: Foundational (blocks every story)

- [X] T002 Write the additive Prisma migration in `api/prisma/schema.prisma` and `api/prisma/migrations/` for new tables Milestone (`target_date` optional date; `responsible_kind` NONE, FIRM_TEAM, VENDORS; `legacy_timeline_item_id` nullable, unique), MilestoneVendor (one current row per milestone and vendor), Task (`milestone_id` nullable; `status` NOT_STARTED, IN_PROGRESS, DONE, default NOT_STARTED; no date; no vendor column), TaskStatusChange (`source` STAFF or MIGRATED; append-only), MilestoneStatusChange (append-only), LegacyReconciliationFlag; add nullable `milestone_id` and `task_id` to `delays` and `coordination_issues` with "at most one of `timeline_item_id` (legacy), `milestone_id`, `task_id`"; add nullable `milestone_id` to `work_schedules`. Legacy timeline tables unchanged
- [X] T003 [P] Write `api/tests/unit/milestone-status.test.ts` first, then implement `api/src/lib/milestone-status.ts`: status from non-archived tasks (no tasks or none non-archived = Not Started; all Done with at least one = Completed; otherwise In Progress per FR-025), milestone progress over non-archived tasks, project progress over non-archived tasks excluding tasks under archived milestones (for example 2 of 5 Done = 40%), 0% when empty (FR-003, FR-025, FR-029 to FR-031, SET-18, SET-19)
- [X] T004 [P] Implement the overdue rule in IST using `api/src/lib/india-date.ts`: target date before today and not Completed; days overdue; computed on read (FR-033 to FR-038); tests in `api/tests/unit/milestone-overdue.test.ts`
- [X] T005 Create the `milestones` API module `api/src/modules/milestones/` with a shared transaction helper that, for every task status move, add, archive, restore or move between milestones, writes a MilestoneStatusChange when the derived status changes, marked automatic with triggering task and actor (FR-026, FR-028, research R-03)
- [X] T006 Record milestone and task creation, edits (including target date and responsibility), archive and restore in shared history with the project as target and old and new values in details, reusing existing actions (FR-062, research R-03a, VM-001-FR-064) via `api/src/lib/history.ts` from `api/src/modules/milestones/routes.ts`

---

## Phase 3: US-01 Create and organise project milestones (P1)

- [X] T007 [P] [US1] Write `api/tests/api/milestones.test.ts` first: create, edit, archive, restore; name required; optional description and target date; empty milestone Not Started and 0%; archived milestone and archived project refuse changes; signed-out requests refused; every change in history; an active project means not archived, whatever its status, as defined in the VM-004 specification (FR-001 to FR-003, FR-008 to FR-010, FR-062)
- [X] T008 [US1] Implement `POST /projects/:projectId/milestones`, `PATCH /milestones/:id`, `POST /milestones/:id/archive` and `/restore` in `api/src/modules/milestones/routes.ts`

## Phase 4: US-02 Create and manage tasks (P1)

- [X] T009 [P] [US2] Write `api/tests/api/tasks.test.ts` first: create under a milestone or standalone; name required; starts Not Started; no task dates; tasks show the milestone's responsibility; standalone tasks show Firm team; no direct vendor assignment; archive and restore with history (FR-011 to FR-015)
- [X] T010 [US2] Implement `POST /projects/:projectId/tasks`, `PATCH /tasks/:id`, `POST /tasks/:id/archive` and `/restore`

## Phase 5: US-03 Manage progress through Kanban (P1)

- [X] T011 [P] [US3] Write `api/tests/api/task-status.test.ts` first: every move creates a permanent TaskStatusChange with old and new status, actor and time; corrections are new entries; concurrent moves handled with row locks (FR-016, FR-017, FR-022)
- [X] T012 [US3] Implement `POST /tasks/:id/status`, `GET /tasks/:id/history`, `GET /milestones/:id/history` (status changes with the automatic marker, the triggering task and the actor, FR-028) and `GET /projects/:projectId/board` (milestones with status, progress, overdue, vendors and tasks; standalone tasks; project progress)
- [X] T013 [US3] Build `web/src/pages/project-board.tsx` as the project's first tab to the approved T035 board mock-ups (SET-29, SET-30: milestone cards in Not Started, In Progress and Completed columns by derived status, not draggable; tasks expanding within the card and moving between its three status groups by drag-and-drop or Move menu; standalone tasks in a separate card with three lanes below the columns; collapsed read-only "Earlier timeline records" section; side column with Project progress, At a glance, Client finance and Recent changes; no Group by or full-screen controls; visual columns scrolling sideways on phones) using the VM-005 board components: milestone sections, Standalone Tasks section, drag and drop plus action menu, collapse with counts, completed milestones may start collapsed, failed move returns the card with a message; a link to a milestone opens the board at that milestone, expanded (FR-018 to FR-024; VM-005-FR-013, FR-033 to FR-038; SET-17)
- [X] T014 [P] [US3] Playwright journeys in `web/e2e/` (board per SET-29): move a task by keyboard and by touch, failed move, the Done message naming the task with project progress, "All tasks done" without status change, board at 375 pixels (VM-005-FR-028, FR-034, FR-037)

## Phase 6: US-04 Calculate milestone progress automatically (P1)

- [X] T015 [P] [US4] Write `api/tests/api/milestone-progress.test.ts` first: all Done → Completed; reopen → In Progress or Not Started; add a task to a Completed milestone → reopens; archive every task → Not Started, 0%, change recorded; no control sets a percentage; the milestone history route returns each automatic change (FR-025 to FR-031, SET-19)
- [X] T016 [US4] Show milestone status and progress read-only on the board and list views; on the board, a milestone card's column is its derived status and cannot be changed by staff (FR-029, FR-031; SET-29) in `web/src/pages/project-board.tsx`

## Phase 7: US-05 View overall project progress (P1)

- [X] T017 [P] [US5] Write tests first, then expose project progress ("N of M tasks done", percentage, bar) excluding archived tasks and tasks under archived milestones (FR-030, SET-18) on the board header in `api/src/modules/milestones/routes.ts` and `web/src/pages/project-board.tsx`

## Phase 8: US-06 Track milestone target dates and overdue milestones (P1)

- [X] T018 [P] [US6] Write tests first: overdue at the IST day boundary with days shown; Completed never overdue; no task overdue or missing-update flags; overdue milestone opens to its incomplete tasks (FR-033 to FR-038) in `api/tests/api/milestone-overdue.test.ts`

## Phase 9: US-07 View milestones in a list/timeline view (P2)

- [X] T019 [P] [US7] Build the list/timeline view replacing `web/src/pages/project-timeline.tsx`: milestones with target date, status, progress and responsible vendors; dated by target date, undated after (FR-032); apply VM-005-FR-039 wording (Milestone, Task; 'Target date' only for milestones) on the board and this view; include the collapsed, read-only "Earlier timeline records" section (SET-28); tests in `web/tests/`

## Phase 10: US-08 Assign vendors to milestones (P2)

- [X] T020 [P] [US8] Write tests first, then implement `PUT /milestones/:id/responsibility`: Firm team, none, or one or more vendors with a current project link; archived vendors shown with a marker; history recorded (FR-004 to FR-006, VM-004-FR-030)
- [X] T021 [US8] Write tests first, then implement the link-removal clearing in `api/src/modules/milestones/responsibility.ts` (end only that vendor's MilestoneVendor rows on the project, keep others, record actor and time; works on archived projects). Call it from the existing link removal in `api/src/modules/links/routes.ts`, replacing the legacy timeline-item clearing there, so link removal no longer changes `timeline_items` or writes `timeline_responsible_changes` (FR-007, FR-061; spec §16.1 item 8). The response field `cleared_timeline_item_ids` becomes `cleared_milestone_ids`; update `api/tests/api/links.test.ts` and `api/tests/api/assignments.test.ts`, naming the superseded assertions in the pull request

## Phase 11: US-09 Schedule vendor work at milestone level (P2)

- [X] T022 [P] [US9] Update `api/tests/api/schedules.test.ts` first: `milestoneId` required for new and edited schedules; vendor linked (active vendor and active project: not archived); team size positive whole number; end after start; overlaps across projects flagged and saved; touching times not overlaps; history kept (FR-039 to FR-045)
- [X] T023 [US9] Change `api/src/modules/schedules/routes.ts` to milestone-level schedules; legacy unmatched schedules stay readable with a null milestone (VM-002 §16.1 item 6)

## Phase 12: US-10 Record vendor milestone pricing (P3)

- [X] T024 [P] [US10] Verify FR-046 to FR-053 against `api/tests/api/pricing.test.ts`: price or sheet per schedule, not both; history kept; content-checked sheets at most 10 MB; authenticated access; no purchase order or payment created

## Phase 13: US-11 Record delays (P2)

- [X] T025 [P] [US11] Update `api/tests/api/delays-issues.test.ts` first, then accept an optional `milestoneId` or `taskId` on `POST /projects/:projectId/delays`; no category, day count or revised date; never edited or deleted (FR-054 to FR-056, FR-060)

## Phase 14: US-12 Record coordination issues (P2)

- [X] T026 [P] [US12] Same for `POST /projects/:projectId/coordination-issues` with optional linked vendors; never edited or deleted; no automatic vendor notes (FR-057 to FR-060)

---

## Phase 15: Legacy timeline migration (SET-13, DEC-23, DEC-33)

- [X] T027 Write `api/tests/api/timeline-migration.test.ts` first: one test per SET-13 item and DEC-23 item (vendor-assigned activity → new milestone named after it with target date = old deadline and vendor moved, activity becomes its task; unassigned activity → standalone task, deadline kept only in the legacy record; milestone deadline → target date, planned date kept; archived items not converted; status mapping with no update = Not Started; schedule matched only on one unambiguous same-project, same-vendor activity, otherwise flagged; each new task starts with one MIGRATED status entry; legacy rows and history unchanged)
- [X] T028 Write the data migration in `api/prisma/migrations/` implementing T027 and writing LegacyReconciliationFlag rows
- [X] T029 Make `GET /projects/:projectId/timeline` read-only for legacy records; refuse legacy write routes with a message pointing to the board; show legacy delays and issues on the converted task or milestone through the legacy link, without rewriting them; this route feeds the "Earlier timeline records" section of the Board and list/timeline views (SET-28, SET-30) (contract; research R-04)
- [X] T030 Produce the migration report for the Product Owner (counts and every flagged record) from a rehearsal on a copy of development data; no in-app reconciliation screen (DEC-33) (`specs/002-timelines-delays/migration-report.md`) — rehearsed 2026-12-03 on a temporary copy with Product Owner approval; development database unchanged

---

## Phase 16: Polish & cross-cutting

- [X] T031 Replace superseded tests (item deadlines, task overdue, manual status) and name each in the pull request (VM-004 SC-005); the Missing update list, its `MISSING_UPDATE` flag and their tests are removed by VM-004 (T014, T021); keep all other timeline, schedule, pricing, delay and issue tests green (`api/tests/api/timeline-items.test.ts`, `api/tests/api/flags.test.ts`, `api/tests/api/progress.test.ts`)
- [X] T032 Measure the board with 50 milestones and 500 tasks (technical recommendation, research R-05) in `api/tests/api/performance.test.ts`
- [X] T033 Run lint, typecheck, `npm test`, Playwright and the quickstart; `graphify update .`; `converge`
- [X] T034 Update `api/prisma/seed.ts` to create sample milestones, tasks (including a standalone task, an overdue milestone and a milestone with several vendors), milestone schedules and task-status history instead of legacy timeline items, safe to run again; update `api/tests/api/seed.test.ts` (VM-PILOT-FR-002) — the sample legacy timeline items are kept as earlier records alongside, because VM-004's dashboard and assignment-status sample states still read them until VM-004 moves them to milestones (no seed test weakened); see verification.md

## Phase 17: Screenshot match (SET-26, 2026-12-02)

**Purpose**: build this module's screens to look exactly like the screenshots (FR-063). T035 comes before T013 and T019.

- [X] T035 GATE: mock-ups of the Kanban board (desktop and 390 pixels) and the list/timeline view with the collapsed "Earlier timeline records" section (SET-28), built from `123028`'s layout with VM-005's board components, approved by the Product Owner before T013 and T019 start (VM-005-FR-042) — list/timeline mock-ups approved 2026-12-02 (SET-29); board mock-ups approved 2026-12-02 with the decisions in SET-30 (canvas https://claude.ai/artifact/8xnEWanovkNy8XLi9dYUxD, boards A to G)
- [X] T036 Build the board, list/timeline view, milestone and task forms and schedule and pricing tables to their screenshots (`123028`, `122900`, `123103`) or approved mock-ups, with no dead space (VM-005-FR-041) in `web/src/pages/`
- [X] T037 Side-by-side images at 1150 and 390 pixels in `verification.md` using VM-005's capture, signed off by the Product Owner (FR-063, VM-005-FR-043) — signed off by the Product Owner on 2026-12-03, with the four listed differences approved (verification.md)

## Dependencies & execution order

- Phase 2 blocks every story. US-03 needs T005; US-04 and US-05 need T003. Phase 15 runs after the schema and rules (Phases 2 to 14) and before the pull request.
- **Cross-module**: needs VM-001 (projects, vendors, staff, shared history) and the VM-005 components (T010, T021 there). Provides milestones, tasks, progress, overdue, responsibility to VM-004; owns the link-removal change (T021). Uses VM-004's existing project links for eligibility.

## Parallel example

After Phase 2: T007, T009, T011, T015, T018, T020, T022, T025 and T026 (test-first tasks in different files) can run in parallel.

## Implementation strategy

MVP: Phase 2 plus US-01 to US-03 (milestones, tasks, board). Then progress, overdue and views, then vendors, schedules, pricing, delays and issues, then the legacy migration rehearsal and report. One pull request.

---

## Phase 18: Convergence

- [X] T038 Refuse price, costing-sheet and schedule-archive changes on an archived project in `api/src/modules/schedules/routes.ts` and `api/src/modules/files/routes.ts`, keeping the link-removal cleanup, with tests per FR-061 (partial)
- [X] T039 Show archived standalone tasks on the Board tab, readable and restorable, in `web/src/pages/project-board.tsx` with tests per FR-011 (partial)
- [X] T040 Mark each archived responsible vendor by name on milestone cards and in the List and timeline view in `web/src/ui/board.tsx` and `web/src/pages/project-board.tsx` per FR-006 (partial)
