# Implementation Plan: VM-004 Dashboard & Vendor/Project Visibility

**Branch**: one implementation branch for VM-004 (constitution I; baseline commit approach is DEC-18) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: approved specification `specs/004-dashboard-vendor-project-visibility/spec.md` (version 1.0), PRD v1.2 and Constitution v2.2.0 when first written (2026-11-30); current governing versions: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-32 (amended 2026-12-03; was SET-20). Spec version 1.1 (clarify session 2026-12-03)

**Status**: Pilot implementation plan. Roadmap stage 5. The milestone-based parts follow VM-002.

**Baseline (amended 2026-12-03)**: implementation starts from `main` at `0985ef4` (pull request #14), which contains VM-001, VM-005 and VM-002. VM-002's milestone and task model, its shared status, progress and overdue functions, its link-removal clearing and its legacy-timeline migration are all merged; the migration was applied to the development database on 2026-12-03 ([VM-002 migration report](../002-timelines-delays/migration-report.md)). Branch: `vm-004-dashboard-vendor-project-visibility`.

## Summary

Keep project links, past links, sections and section assignments as built, and move every milestone-based figure onto VM-002's model: assignment status from a vendor's milestones (FR-011), project progress from VM-002 (FR-016), the project overview (FR-018), directory figures for VM-001 (FR-031), dashboard milestone groups and filters (FR-019, FR-020), the attention list (FR-022) and the recent delays and issues (FR-021). Remove the Missing update list and all task-level dates (FR-032). Link removal also clears the vendor's milestone responsibility (FR-003). Money tiles keep VM-006's figures and visibility (FR-025).

## Technical Context

**Language/Version**: TypeScript, Node 24 or later

**Primary Dependencies**: Express 4, Prisma 6, Zod 3, React 19, Vite 7. No new dependency

**Storage**: PostgreSQL 17; no new table or column

**Testing**: Vitest, Supertest, Testing Library

**Target Platform**: current browsers (ASM-05)

**Project Type**: web application (`api/`, `web/`)

**Performance Goals**: technical recommendation, not an approved requirement: dashboard within 2 seconds at 200 active projects and their milestones

**Constraints**: VM-004 reads VM-002, VM-001 and VM-006 figures and never recalculates them; every dashboard number equals the records it opens (SC-001)

**Scale/Scope**: hundreds of projects; one dashboard for all roles apart from money visibility

## Constitution Check

*Gate before Phase 0 and after Phase 1: both pass.*

| Principle | Result |
|---|---|
| I Spec before code | Pass. Approved spec, no open questions |
| II Fixed stack | Pass. No new dependency |
| III Data rules | Pass. No schema change; links and assignments kept, never deleted |
| IV Security | Pass. Money withheld on the server under VM-006 rules |
| V Tests and done | Pass. Spec test scenarios mapped; superseded tests replaced and named |
| VI Simplicity | Pass. Figures derived on read |
| VII Visual reference | Pass. Changed screens are built to VM-005's rules. Amended 2026-12-03: the dashboard, vendor workspace and project Overview and Vendors tabs match their approved T024 mock-ups instead of `122724` and `123028`, an explicit, recorded owner amendment (SET-32, FR-033); every other page keeps its screenshot |
| VIII Preserve | Pass. Links, sections and blueprint behaviour kept; superseded item behaviour replaced as approved |

## Project Structure

### Documentation

```text
specs/004-dashboard-vendor-project-visibility/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/http-api.md
└── tasks.md           # task list (/speckit-tasks, 2026-12-01)
```

### Source Code

```text
api/src/lib/assignment-status.ts       # rewritten on milestones (FR-011); "No milestones" replaces "No activities"
api/src/modules/links/statuses.ts      # where assignment status is read for both pages (amended 2026-12-03)
api/src/lib/project-health.ts          # health rule unchanged (FR-017); item-based progress and isAfterCompletion leave the VM-004 paths
api/src/lib/deadline-groups.ts         # milestone target dates (FR-019)
api/src/lib/dashboard-sort.ts          # sortMissingUpdate removed (FR-032)
api/src/lib/dashboard-summary.ts       # counts and tiles (FR-023 to FR-026)
api/src/modules/dashboard/routes.ts
api/src/modules/projects/figures.ts, routes.ts  # overview and directory figures (FR-018, FR-031)
api/src/modules/links/routes.ts        # link removal verified only; milestone clearing already done by VM-002 (T021)
api/prisma/seed.ts                     # samples on milestones (amended 2026-12-03)
web/src/pages/dashboard.tsx, project-detail.tsx (Overview and Vendors tabs), vendor-detail.tsx
api/src/modules/dashboard/feeds.ts     # new: cursor-paged bottom-panel feeds (FR-034; amended 2026-12-03)
api/src/lib/feed-cursor.ts            # new: encode and check the opaque cursor (FR-034)
web/src/ui/feed-panel.tsx             # new: fixed-height, hidden-scrollbar, auto-loading panel (FR-034)
web/src/ui/segment-bar.tsx            # new: stacked bar of existing counts, each part a link (FR-035)
web/src/pages/vendors.tsx             # master-detail workspace at 1150 px and wider (FR-036)
web/src/styles.css                    # panel, chart, workspace and timeline styles on VM-005 tokens
```

**Structure Decision**: change the existing modules and library files in place.

**Reuse, not recalculation (amended 2026-12-03)**: every status, progress and overdue figure comes from VM-002's code, never a second calculation (FR-011, FR-016, SC-004): `api/src/lib/milestone-status.ts` (`milestoneStatus`, `milestoneProgress`, `projectProgress`, `overdueDays`, `overdueOn`), the board summary in `api/src/modules/milestones/board.ts`, and the delay and issue presentation in `api/src/modules/milestones/records.ts` (FR-021). The board already opens at a milestone, expanded (`?tab=board&milestone=<id>`), which FR-018 and FR-019 links use.

## Phases of work

Amended 2026-12-03: VM-002 is merged, so the former "before VM-002" phase no longer applies; its verification is phase 1 below.

1. **Preserved behaviour**: verify links, past links, sections, blueprint, money tiles and counts against existing tests (FR-001 to FR-015, FR-023 to FR-025, FR-027 to FR-029). Link removal already clears milestone responsibility (VM-002 T021); VM-004 only verifies it (FR-003).
2. **Onto milestones**: assignment status, progress, overview, directory figures, dashboard groups, filters, sorting, attention list, recent delays and issues; remove Missing update; remove the after-completion notice (SET-31). Each figure reuses VM-002's functions (above).
3. **Migrated data**: verify the milestone views on data converted by VM-002's legacy migration, by replaying that migration's SQL on legacy rows in the guarded test database, as `api/tests/api/timeline-migration.test.ts` does (T020). No database outside the test database is used; a read-only look at the already migrated development database needs the Product Owner's approval.

**Merge timing (SET-23)**: VM-002 reached `main` with pull request #14. The VM-004 pull request MUST merge next, with no pilot deployment between them.

Changed dashboard and overview screens are built in this pull request to VM-005's rules (VM-005-FR-029, FR-038; SET-17).

## Screenshot match (SET-26)

**Rule (SET-26, 2026-12-02)**: every screen MUST look like the uploaded POC screenshots in `docs/images/`: an exact match at the screenshot's width (1150 pixels), no dead space and the screenshots' density (VM-005-FR-005, FR-041). Only unapproved features are left out (the layout closes up), real data differs, and formats another approved specification requires are kept; any other difference needs the Product Owner's written approval before it is built. A screen without a screenshot is approved as a mock-up before it is built (VM-005-FR-042). A screen is complete only when its side-by-side comparison is signed off (VM-005-FR-043).

**This module's screens**: the dashboard matches `122724` (one row of figure tiles, the projects table, panels sized to content; the milestone groups and "no overdue milestones" message sit in the panels row); the project overview header matches `123028`; vendor detail has no screenshot and follows its approved mock-up (FR-033). *Amended 2026-12-03 (SET-32): the dashboard, the vendor workspace and the project Overview and Vendors tabs now follow their approved T024 mock-ups instead of `122724` and `123028`; see Visual redesign below. The header and SET-30 side column are unchanged.*

**Project overview and the existing header and side column (amended 2026-12-03)**: VM-002 already shows, on every project tab, the header facts line (completion date, progress percentage, milestones completed, overdue count) and the SET-30 side column (Project progress, At a glance, Client finance, Recent changes). FR-018 is met by that header and side column together with the Overview tab, so the Overview tab adds only what they do not show: start date, the completion date from VM-001-FR-055 when the project is Completed, and up to 5 open milestones by nearest target date, each opening the board at that milestone. Progress and overdue figures are not repeated on the tab. The project header and side column read the same VM-002 figures, so FR-016 and FR-018 cannot disagree. Mock-up in T024.

**Excluded (SET-31)**: the legacy "items due after the expected completion date" notice is not part of VM-004. It is not added to any requirement, scenario, dashboard part, screen, mock-up, task or test, and leaves the project overview when the overview moves onto milestones. Health stays FR-017.

## Dependencies

VM-002 (milestones, tasks, progress, overdue, responsibility, delays), VM-001 (projects, completion date, history), VM-006 (money figures and visibility), VM-003 (advance list behind the tiles), VM-005 (presentation).

**Reconciled with the order VM-001 → VM-005 → VM-002 → VM-004 → VM-003 → VM-006 (amended 2026-12-03)**: VM-001, VM-005 and VM-002 are merged. VM-003 and VM-006 come later, and VM-004 depends on them only through FR-025's money tiles: the tile figures (verified, unreversed advances; VM-006-FR-012), who may see them (VM-006's permissions table: all three roles; `ADVANCE_VIEWERS`) and the advance list each tile opens (`/client-advances`, VM-003 acceptance scenario 3) already exist as built in Features 003 and 006 on `main`. VM-004 verifies them (T017) and pulls no VM-003 or VM-006 work forward; their rules stay with those modules, and the tiles are verified again when VM-003 and VM-006 change them.

## Migration strategy

None. No schema change. VM-002's migrations are already applied to the development database (2026-12-03), so VM-004 adds no migration and `scripts/held-migrations.json` stays empty.

## Testing strategy

Every assignment-status case, each deadline group at IST midnight, undated milestones, multi-vendor filters, progress with standalone and no tasks, money tiles with each receipt state, link removal on active and archived projects, blueprint on new and older projects, and the absence of task dates and missing-update anywhere (spec Test scenarios).

**Seed (amended 2026-12-03)**: VM-002 kept the seed's legacy timeline items only because VM-004's sample dashboard states read them. VM-004 moves those samples onto milestones: the seed's sample states for every dashboard group, assignment status and the attention list come from VM-002 milestones and tasks, and `api/tests/api/seed.test.ts` asserts them there (no missing-update sample, "No milestones" instead of "No activities"). The legacy items stay only as sample earlier timeline records. The seed is changed and tested, never run against a shared database.

## Regression requirements

Existing link, section and money-tile tests pass. Item-deadline, Missing update, item-progress and item-based assignment-status tests are replaced by tests of the superseding requirements, named beside each change (SC-005).

**Tests expected to be replaced, by name, in the pull request (amended 2026-12-03)**: dashboard groups and Missing update (`api/tests/api/dashboard*.test.ts`, `api/tests/unit/dashboard-sort.test.ts`, `deadline-groups.test.ts`, `web/tests/dashboard*.test.tsx`); item-based assignment status (`api/tests/unit/assignment-status.test.ts`, `api/tests/api/assignments.test.ts`); item-based project figures and the after-completion notice (`api/tests/api/projects.test.ts`, `web/tests/project-overview.test.tsx`, `archived-state`, `list-first` and `navigation-aids` fixtures; SET-31); the `MISSING_UPDATE` flag (`api/tests/unit/timeline-flags.test.ts`, `api/tests/api/flags.test.ts`); the seed's legacy sample states (`api/tests/api/seed.test.ts`); and the browser fixtures (`web/e2e/fixtures.ts`, `poc-data.ts`). Added 2026-12-03: the assertions on `recently_updated` and `recent_activity` in `GET /dashboard/overview` (`api/tests/api/dashboard-overview.test.ts` and the web dashboard tests) move to the feed tests (T029), which cover the same order, filtering and visibility on every page. The after-completion marker on VM-002's read-only earlier-records route (`api/tests/api/timeline-items.test.ts`) belongs to VM-002 and is not changed here.

## Complexity Tracking

None.

## Visual redesign, paging and workspaces (amended 2026-12-03, SET-32)

Source: Product Owner request of 2026-12-03 and the clarify session of the same day (spec v1.1: FR-021, FR-026 and FR-033 clarified; FR-034 to FR-036 and SC-006 new). No business rule, figure, permission or schema changes. Every figure still comes from VM-002, VM-001 or VM-006 code as above. The T024 mock-ups are the reference and the approval gate: T007, T011, T019 and the new T029 to T034 do not start before the Product Owner approves them.

### Dashboard layout (T024-A to T024-E)

From top to bottom at 1150 pixels: compact page header (greeting, IST date, Add vendor, Add project); one **metric strip** grouping Money (FR-025, as VM-006 allows), Projects (FR-023: not archived, in progress) and Vendors (FR-023, FR-024); an **Attention required** workspace (two thirds wide) holding the attention projects as severity-ranked rows (FR-022) above the milestone groups, whose group selector is itself the chart of group counts (FR-019, FR-020, FR-029, FR-035); beside it a **Portfolio** column (one third) with project health and projects by status as stacked bars (FR-017, FR-024, FR-035) and the lowest-progress projects with progress bars and health (FR-026). The last row is the **three equal panels** (FR-034). Tablet (768 to 1149 pixels): the Portfolio column moves below Attention required as a two-column grid; the panels stack. Phone (390 pixels): one column in the same order.

No count appears twice: the metric strip shows only FR-023 and FR-025 figures and the active-vendor count; group counts appear only in the group selector; project status counts only in the status chart.

### The three bottom panels (FR-034, SC-006)

| Property | 1150 px and wider | 768 to 1149 px | Below 768 px (390 phone) |
|---|---|---|---|
| Arrangement | one row, `grid-template-columns: repeat(3, minmax(0, 1fr))`, 12 px gap | stacked, full width | stacked, full width |
| Panel height (fixed) | 420 px: 48 px heading + 372 px list viewport | 380 px: 48 + 332 | 360 px: 48 + 312 |
| Page size | 10 rows | 10 | 10 |

- **Hidden scrollbar, scrolling kept**: the list viewport has `overflow-y: auto`, `scrollbar-width: none` and `::-webkit-scrollbar { display: none }`, so wheel, trackpad, touch and keyboard scroll it while no bar or track shows. A soft fade at the viewport's bottom edge shows there is more, and disappears at the end of the list.
- **Automatic loading**: an `IntersectionObserver` rooted on the viewport watches a sentinel after the last row, with a 160 px margin, and requests the next page. One request per panel at a time; an `AbortController` cancels it if the dashboard unmounts or reloads. Rows are appended, so the rows already shown keep their place; a defensive check drops any id already shown.
- **States**: first-page skeleton; empty text (FR-034); "Loading more" row; failed page: rows kept, "Couldn't load more" with Retry, no automatic retry loop; end of list: "That's everything" row. A failure or load in one panel never affects another (spec Error states).
- **Keyboard and screen readers**: each panel is a `section` labelled by its heading; the viewport is a focusable, labelled region (`tabindex="0"`, visible focus ring) that arrow, Page Up/Down, Home and End scroll; every row is a link reachable by Tab, and tabbing to a row near the end loads the next page. `aria-busy` while loading; a polite live region announces "Loading more", failure and end of list. The heading states nothing extra, so screen readers hear the panel name once.
- **Touch and nested scroll**: `overscroll-behavior-y: auto`, so when a panel reaches its top or end the page continues scrolling; panel heights stay below the phone viewport so the page can always be scrolled outside them. Reduced-motion users get no fade animation.
- **Reload and refresh**: loading the dashboard starts every panel from its newest records. There is no live update; new records appear on the next load, so pages never shift underneath the user.

### API and pagination (contracts/http-api.md)

New, additive routes under the existing dashboard router, all three roles, active session (FR-015): `GET /api/dashboard/feeds/delays-issues`, `/feeds/activity` and `/feeds/recently-updated`, each taking an optional `cursor` and returning `{ items, next_cursor }` (null at the end), 10 items per page.

- **Keyset (cursor) paging, not offsets**: order and cursor are `(created_at desc, kind, id desc)` for delays and issues (both tables read with the same bound, 11 rows each, merged and cut to 10), `(created_at desc, id desc)` for activity, already the current order, and `(updated_at desc, name asc, id asc)` for recently updated projects. The cursor is opaque base64url JSON validated with Zod; a bad cursor is a 400 with the reason.
- **No skipped or repeated rows**: delay, issue and history records are append-only with fixed creation times, so keyset paging alone never repeats or skips one; a newer record waits for the next load. For recently updated projects the first page fixes an `as_of` time carried in the cursor, and later pages leave out any project changed after it (*amended 2026-12-07*: a changed row's earlier time is overwritten, so keeping its old position is not possible; leaving it out means no repeat, and it appears first on the next load). A project archived between pages drops out, as it does from every dashboard view.
- **Recently updated rows (SET-33)**: each row also carries the project's `progress` and `health`, computed by the same VM-002 `projectProgress` and FR-017 `projectHealth` calls the project overview uses, for the page's projects only; no new calculation or field. A test checks every row against `GET /projects/:id`.
- **Visibility unchanged**: the activity feed applies the same rule as today, financial entries only for roles VM-006 allows and never with amounts (VM-006-FR-037, `ADVANCE_VIEWERS`), on every page; delays and issues use the same active-project and non-archived filter, read through VM-002's `records.ts` presentation.
- `GET /api/dashboard/overview` stops returning `recently_updated` and `recent_activity` (the panels own them) and keeps counts and progress; the tests that read those arrays are replaced by name (Regression). `GET /api/dashboard` loses Missing update as already planned and its recent delays and issues move to the feed.
- **Database**: existing tables and orderings are enough; no table, column or migration. Query plans are checked with `EXPLAIN` in the guarded test database at 200 active projects (T022). If an index were ever needed it would be a reviewed migration needing the Product Owner's approval, and it is not expected at pilot volume.

### Project list layout (SET-35, approved 2026-12-07)

`web/src/pages/projects.tsx` shows the VM-001 directory figures (FR-031) in 8 columns from 1150 pixels (Project with the site beneath, Client, Status, Dates, Vendors, Progress, Health, Milestones) and as labelled cards below 1150 pixels, two per row from 701 pixels and one on phones (`.project-table` rules in `web/src/styles.css`). The table keeps its column headings for screen readers in both layouts; every cell carries its `data-label`. Checked by `web/tests/projects-list.test.tsx` and `web/e2e/vm004.e2e.ts` (fit at 1440, 1280 and 1150; cards at 768, 390 and 375; no sideways scroll).

### Charts (FR-035)

Drawn with HTML and CSS stacked bars in a new `web/src/ui/segment-bar.tsx`: no chart library (constitution II, no new dependency). Each segment is a link to the list it counts, carries its number as visible text and an accessible name, and uses VM-005 status colours plus text, never colour alone. Charts read the same response fields as the counts (no second calculation).

*Amended 2026-12-07 (T040; already in contracts/http-api.md)*: the health bar reads `health` on `GET /api/dashboard/overview`, the number of non-archived projects with each FR-017 health (`ONGOING`, `DELAYED`, `COMPLETED`), computed by the same `projectFigures` call as the project overview. Each part opens `#/projects?view=active&health=<value>`, served by the `health` filter on `GET /api/projects` (one of the three values; anything else is a 400), so every number opens the list it counts (SC-001). No other figure, rule or permission is added.

### Vendor workspace (FR-036, T024-F and T024-G)

At 1150 pixels and wider `web/src/pages/vendors.tsx` shows the existing directory (search, category filter, Active and Archived counts, VM-001-FR-026; *amended 2026-12-07, SET-34*: the location, availability and linked-project filters stay on the full directory page, as the approved T024-F mock-up shows) as a 340-pixel list pane and `vendor-detail.tsx` in the remaining width; selecting a vendor sets `#/vendors/:id`, so links, reload and back and forward work, and the list keeps its scroll position and filters. Below 1150 pixels the directory and profile stay separate pages. The profile shows current links as expandable rows (collapsed: project, project status, assignment status and the number of responsible milestones; expanded: each responsible milestone with status, Overdue flag and days, target date and "N of M tasks done", opening the board), then past links, sections, documents and history as a timeline. Existing `GET /api/vendors` and `GET /api/vendors/:id` serve it; the directory is not paged differently.

### Project workspace (T024-H to T024-J)

The header and the SET-30 side column stay exactly as built. The Overview tab shows a short details strip (start date; completion date once Completed) and a **milestone path**: the up to 5 nearest open milestones on a vertical date line with a Today marker, each with target date, status, Overdue flag and days, responsible party and "N of M tasks done", opening the board at that milestone. It is a dated list, not a Gantt view (spec Out of scope), shows no task dates (FR-032) and repeats no progress or overdue total. The Vendors tab shows vendor cards with assignment status and responsible milestones (FR-007).

### Performance

Dashboard first load: the summary, overview and three first pages run in parallel; the panels never load beyond their first page until scrolled. Target as before (technical recommendation): first content within 2 seconds at 200 active projects; each further page within 500 milliseconds in the guarded test database (T022).

### Tests for the redesign

- **API** (guarded test database): each feed paged to its end equals the full ordered set with no duplicates or gaps, including records added and projects changed between pages; equal timestamps across delays and issues; bad cursor refused; financial activity withheld per role on every page; archived projects excluded.
- **Web** (Vitest and Testing Library): `feed-panel` with a mocked observer: loads the next page once, ignores duplicates, keeps rows on failure, retries, shows end of list, announces states; `segment-bar` numbers and links; vendor workspace selection, address and back.
- **Browser** (Playwright, run from `C:/` as before): at 1150 pixels the three panels have identical bounding boxes in height and width and aligned tops (SC-006); at 768 and 390 pixels each keeps its fixed height; no visible scrollbar (computed `scrollbar-width` and a screenshot check); wheel, keyboard and touch scrolling; no horizontal page scroll.
- **Manual** (`verification.md`): screen reader pass (NVDA with Firefox or Chrome) on the panels, side-by-side sign-off against the approved mock-ups at 1150, 768 and 390 pixels. VM-005 T020, the manual accessibility review, stays open and separate.

### Migrated data

Unchanged from phase 3: the dashboard, panels, assignment status and overview are checked on data produced by replaying VM-002's migration SQL in the guarded test database (T020). No migration, reset or seed runs against the development database; a read-only look at it needs the Product Owner's approval. Backups and rehearsal copies are kept.
