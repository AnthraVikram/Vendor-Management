---
description: "Task list for VM-005 UI/UX Overhaul"
---

# Tasks: VM-005 UI/UX Overhaul

**Input**: `specs/baseline/005-ui-ux-overhaul/` — [spec.md](spec.md) (approved v1.0), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/ui-contract.md](contracts/ui-contract.md), [quickstart.md](quickstart.md). Governing: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20.

**Tests**: required (constitution V). Component tests with Testing Library; Playwright for widths, journeys and automated accessibility checks; documented manual visual and accessibility reviews (DEC-19, SET-16). Automated checks do not certify WCAG conformance.

**Scope (SET-17)**: one feature pull request after VM-001. It owns the shared foundations and rules and restyles the pages that exist at delivery. VM-002's board, VM-004's dashboard changes and VM-006's new finance screens are built in their own pull requests to these rules. VM-005 changes no permission, calculation, validation or stored record (FR-031).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [ ] T001 Create `specs/baseline/005-ui-ux-overhaul/verification.md` mapping every acceptance scenario and test scenario to a planned test or manual review record
- [ ] T002 Add Playwright as a development dependency only (constitution II, SET-16) with `playwright.config.ts` and `web/e2e/`; Playwright runs against the built web app with a stubbed or test API, never the development or pilot database; record the one-line reason in `research.md` (already R-01)
- [ ] T003 [P] Add a Playwright step to `.github/workflows/ci.yml` and an `npm` script for it

---

## Phase 2: Foundational (blocks every story)

- [ ] T004 Define the colour, type, spacing and radius tokens in `web/src/styles.css`: near-black navigation and headers, warm off-white background, white cards with subtle grey borders, yellow accent; primary buttons near-black with white text; yellow never a page background or text on light (FR-001, FR-002)
- [ ] T005 [P] Update `web/tests/contrast.test.ts` and `web/tests/visual-system.test.tsx` for the new tokens, changing only assertions FR-001 supersedes (SC-005)
- [ ] T006 Rebuild the status pill in `web/src/badges.tsx` from one fixed map covering all three tables in FR-003 (VM-001/002/004 statuses; VM-001 account and invitation statuses including Replaced; VM-006 states and the SYNC-01 label), text always shown (FR-003, FR-025); tests in `web/tests/`

---

## Phase 3: User Story 1 — Move around easily (P1)

- [ ] T007 [P] [US1] Write tests first, then replace the sidebar with the top navigation in `web/src/main.tsx`: Dashboard, Projects, Vendors and, for Administrators, Staff; current section marked in yellow; product mark, global search and profile control in the bar (US1 scenario 1); every page reachable today stays reachable (FR-006, FR-032, SC-004)
- [ ] T008 [P] [US1] Rebuild `web/src/ui/profile-menu.tsx`: picture or default avatar, name, role, verified contacts, Profile, Change password, Switch user (FR-007, VM-001-FR-023, VM-001-FR-032)
- [ ] T009 [P] [US1] Phone-width menu control: same destinations, closes on selection and Escape, returns focus (FR-009); breadcrumbs kept (FR-008) in `web/src/main.tsx` and `web/src/ui/breadcrumbs.tsx`

## Phase 4: User Story 2 — Work a project from its Kanban board (P1) — shared rules and components only

- [ ] T010 [P] [US2] Build the shared board components in `web/src/ui/`: collapsible milestone section showing name, status, target date, overdue days, responsible vendors, progress and task count; three status columns; task card with no date and no overdue flag; action menu offering the other two statuses, operable by keyboard and touch (FR-033 to FR-037); component tests only
- [ ] T011 [US2] Restyle the project page shell and existing tabs with a summary header; tabs keep their place on reload and in deep links (FR-013; US2 scenario 8; new behaviour: the project page has no URL-based tab state today); the board tab itself is built in VM-002's pull request (SET-17) in `web/src/pages/project-detail.tsx`

## Phase 5: User Story 3 — Read pages quickly (P1)

- [ ] T012 [P] [US3] Restyle tables (readable headers, right-aligned amounts and counts, phone layout keeping labels) in shared table styles (FR-014) in `web/src/styles.css`
- [ ] T013 [US3] Restyle the pages that exist at delivery to the rules: vendors, projects, project shell, dashboard (existing content), staff, sign-in, invitation acceptance, recovery, profile, import, documents, client finance (FR-004, FR-010, FR-015; FR-039 wording is applied by VM-002 when it builds the board and replaces the timeline page) under `web/src/pages/`; dates as day, short month and year, 24-hour times in IST (FR-022)
- [ ] T014 [P] [US3] Compare each screenshot page at its width and record deviations as DEV entries in `specs/baseline/decisions.md` for owner approval at G3 (FR-005, SC-001)

## Phase 6: User Story 4 — Complete actions with confidence (P1)

- [ ] T015 [P] [US4] Forms grouped under headings with every field, rule and message kept; unsaved-changes guard on existing and new profile forms (FR-011, FR-012) using `web/src/ui/unsaved-guard.ts`
- [ ] T016 [P] [US4] Confirmations for archive, removal and switch user naming the record and the owning module's consequence, for example removing a vendor from a project says it leaves its milestones, its schedules are archived, its section assignments end and nothing is deleted (FR-020; US4 scenario 2; VM-004-FR-003) in `web/src/ui/confirm-dialog.tsx`
- [ ] T017 [P] [US4] Success, refusal, empty, loading and partial-failure states (FR-016 to FR-019, FR-021, FR-023); no permanent-deletion control beyond what a spec allows (FR-040) in `web/src/ui/skeleton.tsx` and `web/src/notify.ts`

## Phase 7: User Story 5 — Use it on any device and with any ability (P1)

- [ ] T018 [P] [US5] Playwright checks of every existing page at 375, 390, 768 and 1280 pixels with no sideways scrolling (FR-026) in `web/e2e/`
- [ ] T019 [P] [US5] Playwright automated accessibility checks (WCAG 2.2 A and AA rules), keyboard-only navigation, visible focus on near-black surfaces, 44-pixel touch targets, 200% zoom and reduced motion (FR-024, FR-027) in `web/e2e/`
- [ ] T020 [US5] Record the manual visual review and manual accessibility review in `verification.md` with no unresolved issue (SC-001, SC-002)

## Phase 8: User Story 6 — See progress and completion (P3)

- [ ] T021 [P] [US6] Build the progress-cue components ("N of M tasks done" bar; "All tasks done" only at 100% with at least one task; storing nothing, comparing no people) in `web/src/ui/` (FR-028, FR-030); VM-002 and VM-004 use them

---

## Phase 9: Polish & cross-cutting

- [ ] T022 Update style tests (`staff-nav`, `phone-layout`, `visual-system`) only where FR-001, FR-003 or FR-006 supersede them, naming each in the pull request (SC-005) (`web/tests/staff-nav.test.tsx`, `web/tests/phone-layout.test.tsx`, `web/tests/visual-system.test.tsx`)
- [ ] T023 Run lint, typecheck, `npm test`, Playwright and the quickstart; `graphify update .`; `converge` before the pull request

## Dependencies & execution order

- **Cross-module**: after VM-001 (screens to restyle, profile data); before VM-002, VM-004 and VM-006, which build their new screens with these components and rules (SET-17). No API change.
- Phase 2 blocks every story; T010 and T021 must land before VM-002 starts its board.
- **Built in other modules' pull requests to these rules (SET-17)**: FR-013 and FR-033 to FR-037 (board) in VM-002 tasks T013 and T014; FR-039 (Milestone and Task wording) in VM-002 tasks T013 and T019; FR-029 (positive "no overdue milestones" message) in VM-004 task T019; FR-038 (milestone deep links) in VM-004 tasks T011 and T019 and VM-002 task T013; FR-003 labels on the new finance screens in VM-006 task T015.
- DEC-04 and DEC-05 are needed at visual review G3, not to start.

## Implementation strategy

Foundations (T004 to T006) and navigation (US1) first, then restyle existing pages (US3, US4), then devices and accessibility (US5). One pull request (SET-17).
