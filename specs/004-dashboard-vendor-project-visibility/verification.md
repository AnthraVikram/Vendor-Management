# Verification plan: VM-004 Dashboard & Vendor/Project Visibility

**Status**: planning outline, written 2026-12-03 before implementation. T001 completes the scenario mapping; T026 and T034 fill in the evidence. Nothing here is verified yet.

**Governing**: [spec.md](spec.md) v1.1, [plan.md](plan.md), [decisions.md](../decisions.md) SET-26, SET-30, SET-31, SET-32.

## 1. Approval gates

| Gate | Needed before | State |
|---|---|---|
| T024 mock-ups A to J and F2 approved by the Product Owner | T007, T011, T019, T030 to T034 | Approved 2026-12-03 (SET-33) |
| Product Owner approval to start implementation | any code change | Given 2026-12-03 (local implementation and tests; no merge, push or deploy) |
| Read-only look at the development database | any check outside the test database | Not requested |

## 2. Automated checks (map completed in T001)

| Area | Spec | Test files | Kind |
|---|---|---|---|
| Links, past links, history, concurrency | FR-001 to FR-005, FR-028 | `api/tests/api/links.test.ts` | Preserved |
| Link removal clears responsibility | FR-003, FR-004 | `links.test.ts`, `milestone-responsibility.test.ts`, `assignments.test.ts` | Preserved (VM-002 T021) |
| Sections and assignments | FR-008 to FR-015, FR-030 | `sections.test.ts`, `section-assignments.test.ts` | Preserved |
| Assignment status, every case | FR-011 | `api/tests/unit/assignment-status.test.ts`, `assignments.test.ts` | Replaced by name (SC-005) |
| Progress, health, overview, directory figures | FR-016 to FR-018, FR-031 | `projects.test.ts`, `web/tests/project-overview.test.tsx` | Replaced by name; after-completion assertions removed (SET-31, T028) |
| Milestone groups, filters, sorting at the IST boundary | FR-019, FR-020, FR-029 | `dashboard.test.ts`, `deadline-groups.test.ts`, `web/tests/dashboard.test.tsx` | Replaced by name |
| Missing update removed | FR-021, FR-032 | `timeline-flags.test.ts`, `flags.test.ts`, `dashboard-sort.test.ts` | Replaced by name |
| Attention list, counts, money tiles | FR-022 to FR-025 | `dashboard-summary.test.ts`, `web/tests/dashboard-tiles.test.tsx` | Preserved and extended |
| Bottom-panel feeds, paging to the end; recently updated progress and health equal the overview (SET-33) | FR-021, FR-026, FR-034, SC-006 | new feed tests (T029); `dashboard-overview.test.ts` arrays moved there by name | New |
| Feed panel behaviour | FR-034 | new `web/tests/feed-panel.test.tsx` (T030) | New |
| Charts equal their counts | FR-035, SC-001 | new `web/tests/segment-bar.test.tsx` (T031) | New |
| Vendor workspace selection and address | FR-036 | `web/tests/vendor-detail.test.tsx` and new workspace tests (T033) | Extended |
| Seed sample states on milestones | FR-011, FR-019, FR-022 | `seed.test.ts` (T027) | Replaced by name |

Every replaced test is named in the pull request with the requirement that supersedes it and the test that now covers it (SC-005). No test is removed without a replacement of equal or wider coverage.

## 3. Browser checks (T034)

| Check | Widths | Pass when |
|---|---|---|
| Three panels: same height, same width, aligned tops and bottoms | 1150, 1280, 1440 | Bounding boxes equal to the pixel (SC-006) |
| Panels stacked, each at its fixed height | 768 (380 px), 390 (360 px) | Heights equal; order kept |
| No visible scrollbar or track | all | Computed `scrollbar-width: none`; screenshot shows no bar |
| Scrolling by wheel, keyboard (Tab to viewport, arrows, Page Down, End) and touch | all | Viewport scrolls; next page loads; no page jump. Touch: emulated touch screen at 375 and 390 px (T039), not a real device |
| Failed page, Retry, end of list | 1150 | Rows kept; other panels unaffected; end row shown |
| No horizontal page scroll | 390, 768, 1150 | `scrollWidth` equals viewport width |
| Vendor workspace: select, reload, back | 1150 | Address and right side follow the selection |

## 4. Manual checks

- Screen reader pass (NVDA with Chrome or Firefox) on the three panels: region names, loading, failure and end-of-list announcements, every row reachable.
- Reduced motion: no fade animation.
- VM-005 T020 (full manual accessibility review) stays open and is not closed by this module.

### 4.1 Screen-reader checklist for the three dashboard panels (T037; prepared 2026-12-07, NOT carried out)

Status: **T037 closed by Product Owner decision SET-36 (2026-12-07) for project sign-off. The checklist was not carried out**: nothing below has been checked, and no NVDA result is claimed. VM-005 T020 (manual accessibility review) stays open.

**Review session (prepared 2026-12-07)**: from `web/` (path with an upper-case `C:`), run
`REVIEW_SESSION=1 npx playwright test e2e/vm004-capture.e2e.ts -g "review session" --headed --timeout=0`
(PowerShell: `$env:REVIEW_SESSION='1'; npx playwright test e2e/vm004-capture.e2e.ts -g "review session" --headed --timeout=0`). It builds the app and opens a visible Chromium window on the dashboard with illustrative data: 24 records in each panel (three pages) and archived vendors. No server or database is used. Close the window to end it. Add `REVIEW_EMPTY=1` for step 7 (empty panels), `REVIEW_FAIL=activity` (or `delays-issues`, `recently-updated`) for step 8 (that panel's first later page fails once, then Retry works), and `REVIEW_WIDTH=390` for the phone-width pass. The window is Playwright's Chromium; repeat in your installed Chrome or Firefox against a development instance if you want the checks there too.

**Set-up**: NVDA (current) with Chrome or Firefox on Windows; a dashboard where each panel has more than 10 records (so a second page exists); browser window at least 1150 px wide, then repeat steps 1 to 8 at 390 px. Note the screen reader, browser and versions below.

For each panel (Recent delays and coordination issues, Recent activity, Recently updated projects):

1. [ ] **Find it**: press H through the page; the three panel headings are announced in that order after "Latest across the firm".
2. [ ] **Reach it**: Tab from the milestone groups; the list is announced as "<panel name>, scrollable list, region", and a visible yellow focus ring appears on it.
3. [ ] **Rows**: Tab moves through every row link in order, each announced by its name (delay or issue text, activity target, or project name); Shift+Tab goes back.
4. [ ] **Scroll on its own**: with the list focused, Down arrow, Page Down and End scroll only this list; the other two panels do not move or change.
5. [ ] **Load more**: Tab to the last row (or press End). "Loading more" is announced, then "10 more loaded" (or the number added); focus stays on the same row and the rows above do not move.
6. [ ] **End of list**: keep going until "… That's everything" is announced and shown; no further loading happens.
7. [ ] **Empty**: with a panel that has no records, its empty sentence is read (for example "No delays or coordination issues yet").
8. [ ] **Failure** (development set-up only, for example by stopping the API between pages): "Couldn't load more" is announced; the Retry button is reachable by Tab and, once pressed, loads the page; rows already shown stay.
9. [ ] **Browse mode**: in NVDA browse mode the rows read in order with their links, dates and "Recorded by" lines, with no stray or duplicated text.
10. [ ] **No Load more button**: no button named "Load more" exists in any panel.
11. [ ] **Real phone** (optional, not yet done): on a touch phone with TalkBack or VoiceOver, a swipe inside a panel scrolls only that panel, loads more at its end, and at the end the page carries on scrolling. The automated touch checks (T039) are emulated, not a real device.

| Panel | Steps passed | Steps failed (with notes) | Tester | Date | Screen reader and browser |
|---|---|---|---|---|---|
| Recent delays and coordination issues | | | | | |
| Recent activity | | | | | |
| Recently updated projects | | | | | |

## 5. Migrated data (T020)

- Replay VM-002's migration SQL on legacy rows in the guarded test database, as `api/tests/api/timeline-migration.test.ts` does, then check dashboard groups, feeds, assignment status and overview figures on the result.
- Never run migrations, seeds or resets against the development or any shared database. Keep `vendor_vm002_rehearsal`, `vendor_backup_check_vm002` and every backup.

## 6. Side-by-side sign-off (T026, FR-033 as clarified by SET-32)

**Status: open, not approved.** Captured 2026-12-07 from the built app after T035 and T038, with illustrative data (`web/e2e/vm004-capture.e2e.ts`, run with `CAPTURE_DIR`); the data includes archived vendors (ClearView Glass, Volt Automation) so the T035 Archived labels show. Folder: `specs/004-dashboard-vendor-project-visibility/visual/`.

| Screen | Reference mock-up | 1150 px | 768 px | 390 px | What to look for | Signed off |
|---|---|---|---|---|---|---|
| Dashboard | T024-A, B, D, E | `vm004-dashboard-1150.png` | `vm004-dashboard-768.png` | `vm004-dashboard-390.png` | Archived label beside ClearView Glass on the "Glass partitions, levels 3 and 4" overdue row (T035) | |
| Bottom panels | T024-C | (in the dashboard captures) | (same) | (same) | three equal panels, "Scroll for more" | |
| Vendor workspace | T024-F, G | `vm004-vendor-workspace-1150.png` | `vm004-vendor-workspace-768.png` | `vm004-vendor-workspace-390.png` | pane with search, category, Active/Archived only (SET-34) | |
| Project Overview tab | T024-H, J | `vm004-project-overview-1150.png` | `vm004-project-overview-768.png` | `vm004-project-overview-390.png` | Archived label beside Volt Automation on "Lighting and automation" (T035) | |
| Project Vendors tab | T024-I | not captured | not captured | not captured | (covered by tests; capture on request) | |
| Project list | approved Option A mock-up (SET-35) | `vm004-project-list-1150.png` | `vm004-project-list-768.png` | `vm004-project-list-390.png` | 8-column table fits at 1150; two cards per row at 768; one card per row at 390; milestone filter labels; target date in the Milestones column | |
| Project header and side column | `123028`, SET-30 (unchanged) | (in the Overview captures) | (same) | (same) | unchanged | |

## 7. Evidence (2026-12-07, local implementation)

- **API** (guarded embedded test database, port 54329): 103 files, 762 tests, all passing, including the health filter and counts. Web: 56 files, 466 tests passing (1 skipped, as before). Scripts: 44. Playwright: 179. Lint and both typechecks clean. New: `dashboard-feeds.test.ts` (paging to the end, records added and projects changed between pages, ties, bad cursor, role visibility, SET-33 agreement with `GET /projects/:id`), `vm004-migrated-data.test.ts` (T020: VM-002 migration SQL replayed on legacy rows), performance at 200 active projects (T022: dashboard max 226 ms, overview 172 ms, each feed page 16 ms or less).
- **Web** (Vitest): new `feed-panel.test.tsx`, `vendor-workspace.test.tsx`; dashboard, overview, tiles and fixture tests replaced by name (SC-005).
- **Browser** (Playwright, `e2e/vm004.e2e.ts`): three panels 420 px tall with equal widths and aligned tops at 1150, 1280 and 1440 px; 380 px at 768 and 360 px at 390, stacked; no scrollbar or gutter; wheel and End-key paging to the end with the other panels untouched; failed page and Retry; vendor workspace selection, address and back; no sideways scroll. Automated WCAG 2.2 A and AA checks pass on every page.
- **Images** for the side-by-side review: recaptured 2026-12-07 after T035 and T038; see the index in section 6.
- **Intermittent web test (found and fixed 2026-12-07)**: `web/tests/feed-panel.test.tsx` › "loads the next page by cursor when the end is reached…" failed intermittently with `TypeError: Cannot read properties of undefined (reading 'callback')` (`reachEnd`, line 26): the test fired the end-of-list observer as soon as the second page rendered, before the panel's effect had created the next one. Before the fix: full suite 2 failures in 15 runs, the file alone 2 in 30. Fix (test only, every assertion kept): `reachEnd` now waits for a live observer before firing it. After the fix: the file alone 40 of 40 runs passed; the full web suite 20 of 20 runs passed. The failure of the very first unexplained run could not be identified from logs (its output and Vitest's result cache were overwritten); the reproduced failure is the one above.
- **Converge (T023, 2026-12-07)**: outcome tasks_appended, Phase 11 T035 to T040. T035, T036 (by decision SET-34), T038, T039 and T040 done; T037 open.
- **Final results (2026-12-07)**: lint clean; API and web typechecks clean; API 103 files, 762 tests passing (guarded test database); web 56 files, 468 passing, 1 skipped (as before), 20 consecutive full runs with no failure; scripts 44 passing; Playwright 183 passing, including the touch checks (T039, repeated 3 times: 12 of 12) and the automated WCAG 2.2 A and AA checks.
- **Project list follow-ups (2026-12-07)**: the filter chips read "Has overdue milestones" and "Has milestones due in the next 7 days" (VM-005-FR-039; behaviour unchanged, `web/tests/projects-list.test.tsx`). The longer label made the phone page scroll sideways at 375 px (found by `e2e/pages.e2e.ts`); fixed by letting the phone filter row shrink (`min-width: 0` on `.filter-row` and `.filter-form`), so the chips scroll inside their row as approved (board 8). All page-width checks pass at 375, 390, 768 and 1280 px.
- **Project list table width (resolved 2026-12-07, SET-35)**: the table needed 1,393 px and overflowed at 1150, 1280 and 768 px. The Product Owner approved the Option A mock-up; it is now built as an 8-column table from 1150 px and cards below (two per row from 701 px, one on phones). Checked in the browser: the table fits at 1440, 1280 and 1150 px, cards at 768, 390 and 375 px, no sideways scroll, all facts kept, filters, sort, count and keyboard opening unchanged. Captures recaptured; the two right-scrolled captures were removed as they no longer apply.
- **Final results (2026-12-07, after the project list follow-ups)**: lint clean; both typechecks clean; API 762 passing; web 468 passing, 1 skipped; scripts 44; Playwright 183 passing (55 skipped: the opt-in capture and review sessions), including all 54 accessibility checks and the 4 touch checks.
- **Test-run note**: one full Playwright run hung for more than 10 minutes and was stopped; it left a preview server on port 4173, which later runs reused with an out-of-date build. That server was stopped and every result above comes from fresh builds. The cause of the hang was not found and it did not recur.
- **D-02 Recently updated feed could leave out a just-changed project (found and fixed 2026-12-07, during the VM-003 integration check)**: one run of `api/tests/api/dashboard-feeds.test.ts` › "carries the same VM-002 progress and FR-017 health…" got 2 rows instead of 3. Cause, measured with a temporary probe on the guarded test database: stored change times are written by Prisma's engine and were 1 to 3 ms ahead of the API's own clock (`Date.now()`) in 400 of 400 writes, while the first page cut off at the API's clock (`HAVING MAX(c.at) <= as_of`). Columns are `TIMESTAMP(3)`, so this is clock skew, not stored precision. Fix in `api/src/modules/dashboard/feeds.ts`: the first page has no upper bound and fixes `as_of` as the newest change it saw; later pages keep the same rule, so content, ordering and paging are unchanged. The delays-and-issues and activity feeds were checked: they carry `as_of` in the cursor but never compare with a clock (keyset on stored time and id only), so they are unaffected. Regression test `api/tests/api/dashboard-feeds.test.ts` › "lists a project whose stored change time is ahead of the API clock… (D-02)" sets a stored time 5 s ahead, so it does not depend on timing; it failed before the fix and passes after. The feed file then passed 10 runs in a row.
- **Results after D-02 (2026-12-07)**: lint clean; both typechecks clean; API 103 files, 763 tests passing (guarded test database); web 56 files, 470 passing, 1 skipped; scripts 44; Playwright 190 passing, 55 skipped (opt-in capture and review sessions), including all 54 accessibility checks and the 4 touch checks, on a fresh build with no server left on port 4173.
- **Still open**: Product Owner sign-off of the images against the approved mock-ups (T026); VM-005 T020. T037 closed by decision SET-36 without a manual screen-reader pass (section 4.1).
