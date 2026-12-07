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
| Scrolling by wheel, keyboard (Tab to viewport, arrows, Page Down, End) and touch | all | Viewport scrolls; next page loads; no page jump |
| Failed page, Retry, end of list | 1150 | Rows kept; other panels unaffected; end row shown |
| No horizontal page scroll | 390, 768, 1150 | `scrollWidth` equals viewport width |
| Vendor workspace: select, reload, back | 1150 | Address and right side follow the selection |

## 4. Manual checks

- Screen reader pass (NVDA with Chrome or Firefox) on the three panels: region names, loading, failure and end-of-list announcements, every row reachable.
- Reduced motion: no fade animation.
- VM-005 T020 (full manual accessibility review) stays open and is not closed by this module.

## 5. Migrated data (T020)

- Replay VM-002's migration SQL on legacy rows in the guarded test database, as `api/tests/api/timeline-migration.test.ts` does, then check dashboard groups, feeds, assignment status and overview figures on the result.
- Never run migrations, seeds or resets against the development or any shared database. Keep `vendor_vm002_rehearsal`, `vendor_backup_check_vm002` and every backup.

## 6. Side-by-side sign-off (T026, FR-033 as clarified by SET-32)

| Screen | Reference | 1150 | 768 | 390 | Signed off |
|---|---|---|---|---|---|
| Dashboard | T024-A, B, D, E | | | | |
| Bottom panels and states | T024-C | | | | |
| Vendor workspace | T024-F, G | | | | |
| Project Overview tab | T024-H, J | | | | |
| Project Vendors tab | T024-I | | | | |
| Project header and side column | `123028`, SET-30 (unchanged) | | | | |

## 7. Evidence (2026-12-07, local implementation)

- **API** (guarded embedded test database, port 54329): 103 files, 762 tests, all passing, including the health filter and counts. Web: 56 files, 466 tests passing (1 skipped, as before). Scripts: 44. Playwright: 179. Lint and both typechecks clean. New: `dashboard-feeds.test.ts` (paging to the end, records added and projects changed between pages, ties, bad cursor, role visibility, SET-33 agreement with `GET /projects/:id`), `vm004-migrated-data.test.ts` (T020: VM-002 migration SQL replayed on legacy rows), performance at 200 active projects (T022: dashboard max 226 ms, overview 172 ms, each feed page 16 ms or less).
- **Web** (Vitest): new `feed-panel.test.tsx`, `vendor-workspace.test.tsx`; dashboard, overview, tiles and fixture tests replaced by name (SC-005).
- **Browser** (Playwright, `e2e/vm004.e2e.ts`): three panels 420 px tall with equal widths and aligned tops at 1150, 1280 and 1440 px; 380 px at 768 and 360 px at 390, stacked; no scrollbar or gutter; wheel and End-key paging to the end with the other panels untouched; failed page and Retry; vendor workspace selection, address and back; no sideways scroll. Automated WCAG 2.2 A and AA checks pass on every page.
- **Images** for the side-by-side review: `visual/vm004-{dashboard,vendor-workspace,project-overview}-{1150,768,390}.png`, captured from the built app with illustrative data (`e2e/vm004-capture.e2e.ts`, run with `CAPTURE_DIR`).
- **Still open**: Product Owner sign-off of the images against the approved mock-ups (T026); the manual screen-reader pass of the panels (section 4); VM-005 T020.
