---
description: "Task list for VM-004 Dashboard & Vendor/Project Visibility"
---

# Tasks: VM-004 Dashboard & Vendor/Project Visibility

**Input**: `specs/004-dashboard-vendor-project-visibility/` — [spec.md](spec.md) (approved v1.0), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/http-api.md](contracts/http-api.md), [quickstart.md](quickstart.md). Governing: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20.

**Tests**: required (constitution V); guarded test database only. No schema change.

**Order**: roadmap stage 5, after VM-002 (milestone data, shared status and progress functions, link-removal clearing) and VM-005 (components and rules, SET-17).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [ ] T001 Create `specs/004-dashboard-vendor-project-visibility/verification.md` mapping every acceptance scenario and test scenario; mark tests superseded by milestone-based rules (SC-005)

---

## Phase 2: Foundational

- [ ] T002 Confirm VM-002's `api/src/lib/milestone-status.ts` and overdue rule are the only source of status, progress and overdue used here (FR-016, FR-019, SC-004); no figure stored or recalculated

---

## Phase 3: User Story 1 — See and manage who works on a project (P1)

- [ ] T003 [P] [US1] Verify FR-001, FR-002, FR-004 and FR-005 against `api/tests/api/links.test.ts` (many-to-many, no copying, past links read-only and newest first, history both sides, two people linking the same vendor at once: one succeeds); and FR-028: links, sections and section assignments keep audit fields and are never deleted
- [ ] T004 [P] [US1] Write `api/tests/unit/assignment-status.test.ts` first, then rewrite `api/src/lib/assignment-status.ts`: from the vendor's non-archived milestones on the project; first matching rule of No milestones, Delayed (any overdue), Completed (all Completed), In Progress, Not Started; Firm team and unassigned count for no vendor (FR-011)
- [ ] T005 [US1] Verify link removal in `api/tests/api/links.test.ts` against FR-003 and FR-004: one transaction ends the link, clears milestone responsibility (wired by VM-002 T021), archives the vendor's schedules keeping prices and sheets readable, ends its section assignments and records each change; works on archived projects; relinking restores nothing. The transaction already exists; add only missing tests
- [ ] T006 [US1] Verify FR-030 in `api/tests/api/links.test.ts` and `api/tests/api/section-assignments.test.ts`: milestone responsibility refused without a current link (enforced by VM-002, VM-002-FR-005); section assignment creates a missing link in the same save (FR-013); neither creates the other; no direct task assignment
- [ ] T007 [P] [US1] Show assignment status and responsible milestones on the vendor profile and project page (FR-006, FR-007) in `web/src/pages/vendor-detail.tsx` and `web/src/pages/project-detail.tsx`, to VM-005's rules

## Phase 4: User Story 2 — Organise a project into sections (P1)

- [ ] T008 [P] [US2] Verify FR-008 to FR-010 and FR-012 to FR-015 against `api/tests/api/sections.test.ts` and `section-assignments.test.ts` (names unique ignoring case, 15-section blueprint for new projects only, ended assignments kept, all three roles, history)

## Phase 5: User Story 3 — Understand a project at a glance (P1)

- [ ] T009 [P] [US3] Write tests first, then change `api/src/modules/projects/figures.ts`: progress from VM-002 as "N of M tasks done" (FR-016); health unchanged (FR-017); overview with completion date from VM-001-FR-055, milestones completed of total (non-archived), overdue count and up to 5 open milestones by nearest target date (FR-018)
- [ ] T010 [US3] Supply the VM-001-FR-056 directory figures: vendor count, progress, health, overdue milestone count, earliest open target date (FR-031) in `api/src/modules/projects/figures.ts`
- [ ] T011 [P] [US3] Update the project overview header in `web/src/pages/project-detail.tsx` to VM-005's rules; milestone links open the board at that milestone (VM-005-FR-038)

## Phase 6: User Story 4 — See what needs attention across the firm (P1)

- [ ] T012 [P] [US4] Update `api/tests/api/dashboard*.test.ts` first: groups Overdue, Due today, Coming soon (1 to 7 days), Upcoming (8 to 30), All at the IST boundary; undated only in All; row fields; group counts (FR-019)
- [ ] T013 [US4] Rewrite `api/src/lib/deadline-groups.ts` and `api/src/modules/dashboard/routes.ts` on open milestones of active projects; filters by project, responsible party and status; sorting by target date, project name and most recent task change (FR-019, FR-020)
- [ ] T014 [US4] Recent delays and coordination issues (10, newest first, any level) and removal of the Missing update list, the `MISSING_UPDATE` flag in `api/src/lib/timeline-flags.ts` and `sortMissingUpdate` in `api/src/lib/dashboard-sort.ts` (FR-021, FR-032) in `api/src/modules/dashboard/routes.ts`
- [ ] T015 [US4] Attention list: Delayed and Ongoing projects with overdue milestones, each once with every reason, Delayed first; Completed excluded (FR-022) in `api/src/lib/dashboard-summary.ts`
- [ ] T016 [P] [US4] Business overview counts and count tiles: four overview counts each opening its list; six tiles with each project in exactly one project tile (FR-023, FR-024) in `api/src/lib/dashboard-summary.ts`
- [ ] T017 [P] [US4] Money tiles from VM-006 figures and visibility, withheld on the server where VM-006 refuses (FR-025) in `api/src/lib/dashboard-summary.ts`
- [ ] T018 [P] [US4] Progress list (up to 10, lowest first), recently updated (up to 5) and the recent-changes feed (10, financial entries carry no amount) (FR-026, VM-006-FR-037) in `api/src/modules/dashboard/routes.ts`
- [ ] T019 [US4] Update `web/src/pages/dashboard.tsx` to VM-005's rules: positive "no overdue milestones" message, empty-list wording, every element opens its record (FR-027, FR-029; VM-005-FR-029, FR-038; SET-17)

---

## Phase 7: Polish & cross-cutting

- [ ] T020 Verify the milestone views on migrated data after VM-002's legacy migration (spec Dependencies) (`api/tests/api/dashboard.test.ts` against a migrated copy)
- [ ] T021 Replace superseded tests (item deadlines, Missing update, item progress, item assignment status) and name each in the pull request (SC-005) (`api/tests/api/dashboard*.test.ts`, `api/tests/api/assignments.test.ts`)
- [ ] T022 Measure the dashboard at 200 active projects (technical recommendation) in `api/tests/api/performance.test.ts`
- [ ] T023 Run lint, typecheck, `npm test`, Playwright for the changed screens and the quickstart; `graphify update .`; `converge`

## Phase 8: Screenshot match (SET-26, 2026-12-02)

**Purpose**: this module's screens look exactly like the screenshots (FR-033). T024 comes before T007, T011 and T019.

- [ ] T024 GATE: mock-ups of the vendor detail changes and of where the milestone groups and "no overdue milestones" message sit in the `122724` layout, approved by the Product Owner before T007, T011 and T019 start (VM-005-FR-042)
- [ ] T025 Build the dashboard to `122724` (at 1280 by 800 the tiles and the top of the table show without scrolling), the project overview header to `123028` and vendor detail to its mock-up, with no dead space (VM-005-FR-041, SC-006)
- [ ] T026 Side-by-side images at 1150 and 390 pixels in `verification.md`, signed off by the Product Owner (FR-033, VM-005-FR-043)

## Dependencies & execution order

- US-02 needs nothing new and can start first. US-01, US-03 and US-04 need VM-002 merged.
- **Cross-module**: VM-002 (data, functions, link-removal clearing), VM-001 (completion date, history), VM-006 (money figures), VM-005 (components and rules). Provides directory figures to VM-001's directory.

## Implementation strategy

Verify sections and links first, then assignment status and overview, then the dashboard. One pull request.
