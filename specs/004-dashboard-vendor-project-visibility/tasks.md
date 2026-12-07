---
description: "Task list for VM-004 Dashboard & Vendor/Project Visibility"
---

# Tasks: VM-004 Dashboard & Vendor/Project Visibility

**Input**: `specs/004-dashboard-vendor-project-visibility/` — [spec.md](spec.md) (approved v1.0; v1.1 clarifications 2026-12-03), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/http-api.md](contracts/http-api.md), [quickstart.md](quickstart.md). Governing: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-32 (amended 2026-12-03; was SET-20).

**Tests**: required (constitution V); guarded test database only. No schema change.

**Order**: roadmap stage 5, after VM-002 (milestone data, shared status and progress functions, link-removal clearing) and VM-005 (components and rules, SET-17).

**Baseline (amended 2026-12-03)**: `main` at `0985ef4` (pull request #14) contains VM-001, VM-005 and VM-002; branch `vm-004-dashboard-vendor-project-visibility`. See the plan's amended Baseline, Phases, Dependencies, Seed and test-replacement sections, and SET-31.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [X] T001 Create `specs/004-dashboard-vendor-project-visibility/verification.md` mapping every acceptance scenario and test scenario; mark tests superseded by milestone-based rules (SC-005) — *Amended 2026-12-03 (SET-32): a planning outline of `verification.md` was written on 2026-12-03 (scenario map, redesign checks, migrated-data safeguards, sign-off table); this task completes it*

---

## Phase 2: Foundational

- [X] T002 Confirm VM-002's `api/src/lib/milestone-status.ts` and overdue rule are the only source of status, progress and overdue used here (FR-016, FR-019, SC-004); no figure stored or recalculated — *Amended 2026-12-03: the functions are `milestoneStatus`, `milestoneProgress`, `projectProgress`, `overdueDays` and `overdueOn` in `api/src/lib/milestone-status.ts`, and the board summary in `api/src/modules/milestones/board.ts`; dashboard and project figures call these and add no calculation of their own*

---

## Phase 3: User Story 1 — See and manage who works on a project (P1)

- [X] T003 [P] [US1] Verify FR-001, FR-002, FR-004 and FR-005 against `api/tests/api/links.test.ts` (many-to-many, no copying, past links read-only and newest first, history both sides, two people linking the same vendor at once: one succeeds); and FR-028: links, sections and section assignments keep audit fields and are never deleted
- [X] T004 [P] [US1] Write `api/tests/unit/assignment-status.test.ts` first, then rewrite `api/src/lib/assignment-status.ts`: from the vendor's non-archived milestones on the project; first matching rule of No milestones, Delayed (any overdue), Completed (all Completed), In Progress, Not Started; Firm team and unassigned count for no vendor (FR-011) — *Amended 2026-12-03: assignment status is read for both pages through `api/src/modules/links/statuses.ts`, which moves off timeline items too; the no-milestones state reads "No milestones" (`NO_MILESTONES`, already in the VM-005 status pill map) instead of "No activities"*
- [X] T005 [US1] Verify link removal in `api/tests/api/links.test.ts` against FR-003 and FR-004: one transaction ends the link, clears milestone responsibility (wired by VM-002 T021), archives the vendor's schedules keeping prices and sheets readable, ends its section assignments and records each change; works on archived projects; relinking restores nothing. The transaction already exists; add only missing tests — *Amended 2026-12-03: VM-002 T021 already implemented and tested the milestone clearing (`api/tests/api/milestone-responsibility.test.ts`, `links.test.ts`, `assignments.test.ts`); this task only adds any missing FR-003 and FR-004 checks*
- [X] T006 [US1] Verify FR-030 in `api/tests/api/links.test.ts` and `api/tests/api/section-assignments.test.ts`: milestone responsibility refused without a current link (enforced by VM-002, VM-002-FR-005); section assignment creates a missing link in the same save (FR-013); neither creates the other; no direct task assignment
- [X] T007 [P] [US1] Show assignment status and responsible milestones on the vendor profile and project page (FR-006, FR-007) in `web/src/pages/vendor-detail.tsx` and `web/src/pages/project-detail.tsx`, to VM-005's rules — *Amended 2026-12-03 (SET-32): the vendor profile is built inside the master-detail workspace (T033) as the approved T024-F and T024-G mock-ups show, with current links as expandable rows; still blocked by the T024 gate*

## Phase 4: User Story 2 — Organise a project into sections (P1)

- [X] T008 [P] [US2] Verify FR-008 to FR-010 and FR-012 to FR-015 against `api/tests/api/sections.test.ts` and `section-assignments.test.ts` (names unique ignoring case, 15-section blueprint for new projects only, ended assignments kept, all three roles, history)

## Phase 5: User Story 3 — Understand a project at a glance (P1)

- [X] T009 [P] [US3] Write tests first, then change `api/src/modules/projects/figures.ts`: progress from VM-002 as "N of M tasks done" (FR-016); health unchanged (FR-017); overview with completion date from VM-001-FR-055, milestones completed of total (non-archived), overdue count and up to 5 open milestones by nearest target date (FR-018) — *Amended 2026-12-03: progress uses VM-002's `projectProgress`; the item-based `projectProgress` in `api/src/lib/project-health.ts` and the after-completion count (`after_completion_count`, `isAfterCompletion`) leave the overview, which is SET-31, with their tests replaced by name*
- [X] T010 [US3] Supply the VM-001-FR-056 directory figures: vendor count, progress, health, overdue milestone count, earliest open target date (FR-031) in `api/src/modules/projects/figures.ts` — *Amended 2026-12-03: overdue milestone count and earliest open target date come from VM-002's `overdueDays` on non-archived open milestones*
- [X] T011 [P] [US3] Update the project overview header in `web/src/pages/project-detail.tsx` to VM-005's rules; milestone links open the board at that milestone (VM-005-FR-038) — *Amended 2026-12-03: VM-002 already shows the header facts line and the SET-30 side column (Project progress, At a glance, Client finance, Recent changes) on every tab; the Overview tab adds only start date, the VM-001-FR-055 completion date and up to 5 open milestones, without repeating progress or overdue figures (plan, Project overview); still blocked by the T024 gate* — *Amended 2026-12-03 (SET-32): Overview tab as the approved T024-H mock-up: details strip and the milestone path of up to 5 open milestones; header and side column unchanged*

## Phase 6: User Story 4 — See what needs attention across the firm (P1)

- [X] T012 [P] [US4] Update `api/tests/api/dashboard*.test.ts` first: groups Overdue, Due today, Coming soon (1 to 7 days), Upcoming (8 to 30), All at the IST boundary; undated only in All; row fields; group counts (FR-019)
- [X] T013 [US4] Rewrite `api/src/lib/deadline-groups.ts` and `api/src/modules/dashboard/routes.ts` on open milestones of active projects; filters by project, responsible party and status; sorting by target date, project name and most recent task change (FR-019, FR-020)
- [X] T014 [US4] Recent delays and coordination issues (10, newest first, any level) and removal of the Missing update list, the `MISSING_UPDATE` flag in `api/src/lib/timeline-flags.ts` and `sortMissingUpdate` in `api/src/lib/dashboard-sort.ts` (FR-021, FR-032) in `api/src/modules/dashboard/routes.ts` — *Amended 2026-12-03: replace the named `MISSING_UPDATE` tests in `api/tests/unit/timeline-flags.test.ts` and `api/tests/api/flags.test.ts`; the earlier-records route keeps its other read-only fields (VM-002)* — *Amended 2026-12-03 (SET-32): the recent delays and issues are served page by page by the delays-issues feed (T029)*
- [X] T015 [US4] Attention list: Delayed and Ongoing projects with overdue milestones, each once with every reason, Delayed first; Completed excluded (FR-022) in `api/src/lib/dashboard-summary.ts`
- [X] T016 [P] [US4] Business overview counts and count tiles: four overview counts each opening its list; six tiles with each project in exactly one project tile (FR-023, FR-024) in `api/src/lib/dashboard-summary.ts`
- [X] T017 [P] [US4] Money tiles from VM-006 figures and visibility, withheld on the server where VM-006 refuses (FR-025) in `api/src/lib/dashboard-summary.ts`
- [X] T018 [P] [US4] Progress list (up to 10, lowest first), recently updated (up to 5) and the recent-changes feed (10, financial entries carry no amount) (FR-026, VM-006-FR-037) in `api/src/modules/dashboard/routes.ts` — *Amended 2026-12-03 (SET-32): recently updated projects and the recent-changes feed are served page by page by their feeds (T029) and leave `GET /dashboard/overview`; the progress list stays (up to 10, lowest first)*
- [X] T019 [US4] Update `web/src/pages/dashboard.tsx` to VM-005's rules: positive "no overdue milestones" message, empty-list wording, every element opens its record (FR-027, FR-029; VM-005-FR-029, FR-038; SET-17) — *Amended 2026-12-03: milestone wording per VM-005-FR-039 ("Target date", never "Deadline" or "item"); the Overdue and Missing update panels below the panels row are replaced by the milestone groups; still blocked by the T024 gate* — *Amended 2026-12-03 (SET-32): the groups sit in the Attention required workspace of the approved T024-A layout, the group selector doubling as the chart of group counts (FR-035)*

---

## Phase 7: Polish & cross-cutting

- [X] T020 Verify the milestone views on migrated data after VM-002's legacy migration (spec Dependencies) (`api/tests/api/dashboard.test.ts` against a migrated copy) — *Amended 2026-12-03: replay VM-002's migration SQL on legacy rows in the guarded test database, as `api/tests/api/timeline-migration.test.ts` does, and check the dashboard, assignment status and overview figures on the result; the development database (migrated 2026-12-03) is read only with the Product Owner's approval*
- [X] T021 Replace superseded tests (item deadlines, Missing update, item progress, item assignment status) and name each in the pull request (SC-005) (`api/tests/api/dashboard*.test.ts`, `api/tests/api/assignments.test.ts`) — *Amended 2026-12-03: the files to replace are listed in the plan's test-replacement section, including the seed test (T027) and the after-completion tests (T028)*
- [X] T022 Measure the dashboard at 200 active projects (technical recommendation) in `api/tests/api/performance.test.ts` — *Amended 2026-12-03 (SET-32): also time each feed page (target 500 milliseconds) and check feed query plans with `EXPLAIN`; no index is added without a reviewed, approved migration*
- [X] T023 Run lint, typecheck, `npm test`, Playwright for the changed screens and the quickstart; `graphify update .`; `converge` — *Done 2026-12-07: lint, typecheck, API, web, scripts and Playwright suites run; `graphify update .`; converge run with outcome tasks_appended (Phase 11, T035 to T040). Intermittent web test noted in verification.md*

## Phase 8: Screenshot match (SET-26, 2026-12-02)

**Purpose**: this module's screens look exactly like the screenshots (FR-033). T024 comes before T007, T011 and T019.

- [X] T024 GATE: mock-ups of the vendor detail changes and of where the milestone groups and "no overdue milestones" message sit in the `122724` layout, approved by the Product Owner before T007, T011 and T019 start (VM-005-FR-042) — *Amended 2026-12-03: mock-ups prepared for review on 2026-12-03, together with the Overview tab reconciliation (T011); T007, T011 and T019 do not start before approval* — *Amended 2026-12-03 (SET-32): revised mock-ups T024-A to T024-J (dashboard command centre at 1150, 768 and 390 pixels with the three equal panels and their states, the positive message, the vendor workspace, the project Overview and Vendors tabs) replace the first set; the gate now also covers T030 to T034. Generating a mock-up is not approval* — *Approved by the Product Owner on 2026-12-03 (SET-33): boards A to J and F2 with illustrative data; no project-level delays on Overview; recently updated rows show VM-002 progress and health*
- [X] T025 Build the dashboard to `122724` (at 1280 by 800 the tiles and the top of the table show without scrolling), the project overview header to `123028` and vendor detail to its mock-up, with no dead space (VM-005-FR-041, SC-006) — *Amended 2026-12-03 (SET-32): for the dashboard, vendor workspace and project Overview and Vendors tabs the reference is the approved T024 mock-up instead of `122724` and `123028`; all other VM-005 rules still apply*
- [ ] T026 Side-by-side images at 1150 and 390 pixels in `verification.md`, signed off by the Product Owner (FR-033, VM-005-FR-043) — *Amended 2026-12-03 (SET-32): side-by-side images compare these screens with their approved mock-ups at 1150, 768 and 390 pixels*

## Dependencies & execution order

- US-02 needs nothing new and can start first. US-01, US-03 and US-04 need VM-002 merged.
- **Cross-module**: VM-002 (data, functions, link-removal clearing), VM-001 (completion date, history), VM-006 (money figures), VM-005 (components and rules). Provides directory figures to VM-001's directory.

## Implementation strategy

Verify sections and links first, then assignment status and overview, then the dashboard. One pull request.

---

## Phase 9: Plan amendment (2026-12-03)

Added after the readiness review on the merged foundation; numbering continues, no earlier task is changed or removed.

- [X] T027 Move the seed's sample dashboard states onto VM-002 milestones and tasks (every dashboard group, every assignment status including "No milestones", the attention list, recent delays and issues at each level), keeping the legacy items only as sample earlier timeline records; replace the legacy-based assertions in `api/tests/api/seed.test.ts` by name; never run the seed against a shared database (plan, Seed; FR-019, FR-011, FR-022)
- [X] T028 Remove the "items due after the expected completion date" notice from the project overview and from `GET /projects/:id` (`after_completion_count`), and replace the tests that assert it (`api/tests/api/projects.test.ts`, `web/tests/project-overview.test.tsx` and the fixtures in `archived-state`, `list-first` and `navigation-aids`) by name; add nothing in its place; health stays FR-017 (SET-31)

---

## Phase 10: Visual redesign and paging (2026-12-03, SET-32)

Added after the clarify session of 2026-12-03 (spec v1.1). Numbering continues; no earlier task is removed. T030 to T034 are blocked by the T024 gate; nothing here starts before the Product Owner approves implementation.

- [X] T029 [US4] Write API tests first (each feed paged to its end equals the full ordered set, records added and projects changed between pages, recently updated rows carrying VM-002 progress and FR-017 health equal to `GET /projects/:id` (SET-33), equal timestamps across delays and issues, bad cursor 400, financial activity withheld per role on every page, archived projects excluded), then add `api/src/lib/feed-cursor.ts` and `api/src/modules/dashboard/feeds.ts` with `GET /dashboard/feeds/delays-issues`, `/feeds/activity` and `/feeds/recently-updated` (keyset, `as_of` bound, 10 per page); remove `recently_updated` and `recent_activity` from `GET /dashboard/overview` and replace their tests by name (FR-021, FR-026, FR-034, SC-006; contract Feed paging)
- [X] T030 [P] [US4] Write tests first with a mocked `IntersectionObserver`, then build `web/src/ui/feed-panel.tsx`: fixed height, hidden scrollbar, focusable labelled viewport, automatic next page, one request at a time, duplicate guard, loading, empty, failed-page with Retry, end-of-list, live-region announcements, bottom fade (FR-034; plan, The three bottom panels)
- [X] T031 [P] [US4] Write tests first, then build `web/src/ui/segment-bar.tsx`: stacked bars of existing counts, numbers as text, each part a link (FR-035)
- [X] T032 [US4] Build the dashboard to the approved T024-A to T024-E mock-ups in `web/src/pages/dashboard.tsx` and `web/src/styles.css`: metric strip, Attention required workspace, Portfolio column, three equal panels at 420, 380 and 360 pixels; depends on T019, T029 to T031
- [X] T033 [US1] Build the vendor master-detail workspace at 1150 pixels and wider in `web/src/pages/vendors.tsx` and `vendor-detail.tsx` (address-driven selection, back and forward, list keeps its place; separate pages below 1150) as the approved T024-F and T024-G mock-ups show; together with T007 (FR-036)
- [X] T034 Playwright checks at 1150, 768 and 390 pixels: identical panel boxes and aligned tops at 1150 (SC-006), fixed heights when stacked, no visible scrollbar, wheel, keyboard and touch scrolling, automatic loading to the end, no horizontal page scroll; record a manual screen-reader pass of the panels in `verification.md` (FR-034, FR-036); VM-005 T020 stays separate and open

## Phase 11: Convergence

- [X] T035 Mark an archived responsible vendor as archived on the dashboard milestone rows and on the Overview milestone path per Spec Edge Cases (responsible vendor archived) and FR-019 (partial) — *Done 2026-12-07: an Archived badge follows an archived responsible vendor on dashboard milestone rows (`dashboard.tsx`) and on the Overview milestone path (`project-detail.tsx`); tests in `web/tests/dashboard.test.tsx` and `project-overview.test.tsx`*
- [X] T036 Give the vendor workspace pane the directory's remaining filters (location, availability, linked project), or record the Product Owner's confirmation of the approved T024-F reduced set, per FR-036 (partial) — *Done 2026-12-07 by decision, no filters added: the Product Owner confirmed the approved T024-F reduced set (search, category, Active/Archived); recorded as SET-34 and in FR-036 (clarified) and plan.md; `web/tests/vendor-workspace.test.tsx` asserts the pane has exactly these and no location, availability or linked-project filter*
- [X] T037 Carry out the manual screen-reader pass of the three dashboard panels and record the result in verification.md section 4 per T034 (partial) — *Still open 2026-12-07: checklist prepared in verification.md section 4.1; the Product Owner will carry it out. Not performed and not passed* — *Closed 2026-12-07 by Product Owner decision SET-36 for project sign-off. The manual NVDA pass was not performed; VM-005 T020 stays open*
- [X] T038 Rename the project directory's "Next deadline" column to "Next target date" per FR-031 and VM-005-FR-039 (partial) — *Done 2026-12-07: the project list column reads "Target date" (header and data-label); `web/tests/projects-list.test.tsx` checks it and that no "deadline" column remains*
- [X] T039 Add a touch-scrolling browser check of a bottom panel, or move touch scrolling to the manual checklist in verification.md, per plan: Tests for the redesign (partial) — *Done 2026-12-07: `web/e2e/vm004.e2e.ts` touch checks at 375 and 390 px (emulated touch screen in Chromium, raw touch events): a swipe pages only its panel to the end, the others stay on their first page, the page does not move while the list scrolls, and at a list end the swipe carries on to the page. No real-device test has been done; the manual checklist covers a phone*
- [X] T040 Record the overview health counts and the project list health filter in plan.md's API section per plan: Charts (unrequested) — *Done 2026-12-07: plan.md Charts section documents the existing overview `health` counts and the `GET /api/projects?health=` filter; no behaviour added*
