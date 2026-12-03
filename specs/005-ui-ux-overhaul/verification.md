# Verification: VM-005 UI/UX Overhaul

Maps every acceptance scenario and test scenario to the automated test or review that covers it (T001). Component tests are in `web/tests/`, browser checks in `web/e2e/` (`npm run e2e`). Scenarios whose screens are built by another module's pull request (SET-17) name that module; VM-005 supplies the components and rules they use.

## Acceptance scenarios

| Scenario | Covered by |
|---|---|
| US1-1 top bar: mark, sections, current in yellow, search, profile control | `top-navigation.test.tsx`; `accessibility.e2e.ts` (keyboard order, yellow ring on the bar) |
| US1-2 no staff or invitation controls for Office Team and Accountant | `staff-nav.test.tsx`; `pages.e2e.ts` (Office Team journey); server checks unchanged (VM-001) |
| US1-3 phone menu control | `top-navigation.test.tsx` (Escape, focus return, closes on selection); `pages.e2e.ts` (390 px journey) |
| US1-4 breadcrumbs on vendor, project and import pages | `navigation-aids.test.tsx`; `project-tabs.test.tsx` (kept across tabs) |
| US1-5 unsaved changes ask first | `profile-menu.test.tsx`, existing unsaved-guard tests; profile name form guarded (VM-001) |
| US1-6 default avatar | `profile-menu.test.tsx`, `vm001-account-pages.test.tsx` |
| US2-1 summary header; Board tab selected | Summary header and tabs: `project-tabs.test.tsx`. Board tab as first and default: **VM-002** tasks T013, T014 (SET-17) |
| US2-2 milestone sections with three columns, then Standalone Tasks | Components: `board.test.tsx`. Board tab: **VM-002** T013 |
| US2-3 collapsed milestone keeps its facts | `board.test.tsx` |
| US2-4 move by drag or menu; failed save returns the card | `board.test.tsx`. Against the API: **VM-002** T013, T014 |
| US2-5 no milestone Done control; no task date or overdue flag | `board.test.tsx` |
| US2-6 phone: status groups stacked, menu moves | CSS rule (`.board-columns` one column under 700 px); browser check of the board: **VM-002** |
| US2-7 dashboard link opens the board at a milestone | **VM-004** T011, T019 and **VM-002** T013 (FR-038) |
| US2-8 tab kept on reload | `project-tabs.test.tsx`; `pages.e2e.ts` (reload) |
| US3-1 screenshot comparison | `capture.e2e.ts` side-by-side images in `visual/` at 1150, 1280 and 390 px (T035); Product Owner sign-off (T036, below) |
| US3-2 records before the add form, which takes focus | `list-first.test.tsx` (unchanged) |
| US3-3 each status kind has its own text and treatment | `status-pill.test.tsx`; `visual-system.test.tsx` |
| US3-4 shared loading, empty, error, success patterns | `loading-placeholders.test.tsx`, `partial-failure.test.tsx`, existing empty-state and notice tests |
| US3-5 at 1280 by 800: full width, no empty band or empty panel area, dashboard tiles and table top visible | `screenshot-match.e2e.ts` (17 signed-in pages); dashboard captures in `visual/122724-*` |
| US4-1 refusals name fields; typed values stay | `client-errors.test.tsx` and form tests (unchanged) |
| US4-2 vendor removal confirmation states the consequence and that nothing is deleted | `navigation-aids.test.tsx` (today's consequence; VM-004 restates it for milestones) |
| US4-3 archive confirmation names the record, kept and restorable | `archived-state.test.tsx` (unchanged) |
| US4-4 success message names record and action | existing notice tests (unchanged) |
| US5-1 375, 390, 768, 1280 px without sideways scrolling | `pages.e2e.ts` (every page, signed in and out) |
| US5-2 keyboard only with visible focus | `accessibility.e2e.ts` (top bar order, open a project, move between tabs); moving a task by keyboard: `board.test.tsx` and **VM-002** |
| US5-3 automated accessibility checks | `accessibility.e2e.ts` (axe, WCAG 2.0/2.1/2.2 A and AA tags, every page at 1280 and 390 px) |
| US6-1 Done message names the task and the progress | `progress-cue.test.tsx` (`taskDoneMessage`); wiring: **VM-002** |
| US6-2 "All tasks done" only at 100% with a task; status unchanged | `progress-cue.test.tsx`; project wiring: **VM-002** |
| US6-3 no cue with no tasks | `progress-cue.test.tsx` |
| US6-4 positive "no overdue milestones" message | **VM-004** T019 (FR-029) |

## Test scenarios

| Scenario | Covered by |
|---|---|
| Long text | `pages.e2e.ts` fixtures use a long vendor name at every width |
| 200% zoom | `accessibility.e2e.ts` (640 px layout, every signed-in page) |
| Reduced motion | `accessibility.e2e.ts`; CSS turns off every animation and transition |
| Keyboard-only journeys, including moving a task | `accessibility.e2e.ts`; `board.test.tsx` (task menu by keyboard) |
| Focus on near-black surfaces | `accessibility.e2e.ts` (yellow ring on the top bar) |
| Deep links into project tabs and milestones | `project-tabs.test.tsx`, `pages.e2e.ts`; milestones: **VM-002**, **VM-004** |
| Tables as cards at 390 px | `phone-layout.test.tsx`; `pages.e2e.ts` |
| Board at 375 px | CSS rule; browser check: **VM-002** |
| Failed task move | `board.test.tsx` |
| Partial page failure | `partial-failure.test.tsx` (documents, history panel); every independently loaded part uses `ui/load-failure.tsx` (T017, T024) |
| Each role's navigation | `staff-nav.test.tsx`, `pages.e2e.ts` |
| Profile with and without a picture | `profile-menu.test.tsx`, `vm001-account-pages.test.tsx` |
| Every status with its own text and treatment | `status-pill.test.tsx` |
| 44 px touch targets on phones | `accessibility.e2e.ts` (dashboard, vendors, projects, project vendors, staff, profile) |
| No dead space (FR-041, SC-006) | `screenshot-match.e2e.ts` |
| Dashboard greeting by India time (122724) | `dashboard-overview.test.tsx` (morning, afternoon, evening; plain title without a name) |
| Change password on Profile (board 3) | `vm001-account-pages.test.tsx` (same request as the profile menu) |
| Phone filter chips scroll inside their row (board 8) | `phone-layout.test.tsx`; `pages.e2e.ts` (no sideways page scrolling at 375 and 390 px) |

## Style tests changed (SC-005)

Only where FR-001, FR-003 or FR-006 supersede them, each marked in the file:

- `contrast.test.ts`: the purple "completed" pair becomes the neutral and under-way pairs (FR-003); primary button pairs and the warm page background added (FR-001).
- `visual-system.test.tsx`: primary buttons near-black with white text, yellow only for one attention action (FR-001); one rule per treatment (FR-003); top bar and breadcrumb strip replace sidebar and workspace in the large-panel list (FR-006).
- `staff-nav.test.tsx`: section order Dashboard, Projects, Vendors, Staff (FR-006).
- `navigation-aids.test.tsx`, `profile-menu.test.tsx`: the shell's bar class is `topnav` (FR-006).

Behaviour tests that render the project page now open the tab they check, because the areas became tabs (FR-013): `archived-state`, `history-panel`, `navigation-aids`, `pricing-controls`, `project-overview`, `project-vendors`. No assertion was removed. `vm001-account-pages.test.tsx` now confirms before removing a picture (FR-020).

## Manual visual review (T014, first pass; superseded)

Superseded by the side-by-side comparison (T035) and the sign-off (T036) below: SET-26 withdrew DEV-10 to DEV-15. Kept as the record of the first pass. 2026-12-02, by the implementer, Chromium with the stubbed API, at the screenshots' width (1150 px) and at 390 px:

| Screenshot | Page compared | Result |
|---|---|---|
| 122618 Sign-in | Sign-in | Same fields order, near-black primary button, yellow accent; layout differs (DEV-15) |
| 122654 Invite team | Staff | Table and pill styling follow; action spacing fixed during review |
| 122724 Dashboard | Dashboard | Top bar, tiles and cards follow; approved figures only (DEV-04) |
| 122809 Projects list | Projects | Top bar with yellow current mark, table headers, pills, right-aligned counts; filters differ (DEV-11) |
| 122900 New project form | Add project | Grouped sections, near-black Save; sticky-bar scroll padding added during review |
| 123028 Project detail | Project page | Breadcrumb, header, tabs under a summary header (DEV-12) |
| 123103 BOM table | Client finance, imports | Table pattern followed; BOM itself not approved (DEV-09) |
| 123224 Client report | Documents, history | Card styling followed; client reports not approved (DEV-09) |

Deviations DEV-10 to DEV-15 are recorded in `decisions.md` for owner approval at G3, with DEC-04 (layouts without a screenshot) and DEC-05 (brand files).

## Manual accessibility review (T020)

**Open: not yet performed.** Nothing below has been run. Automated checks pass and supplement, but do not replace, this review (SC-002, constitution V); they do not certify WCAG conformance. Record each result as Pass, Fail (with what happened) or Not applicable, then the reviewer, date, devices, browsers and assistive technology used.

**Set-up.** Run the app with `npm run dev` and open http://localhost:5173. Sign in once as an Administrator (sees Staff) and once as Office Team (does not). In development, one-time codes are shown at http://localhost:4000/api/dev/otp-codes. Use desktop Chrome or Edge with NVDA (Windows), and one Android phone with TalkBack in Chrome, plus, if available, one iPhone with VoiceOver in Safari.

### Already covered by automation (re-check only if something looks wrong)

| Area | Automated check |
|---|---|
| WCAG 2.0 to 2.2 A and AA rules detectable by axe (names, roles, contrast, labels, landmarks) | `accessibility.e2e.ts`, every page at 1280 and 390 px |
| Top bar keyboard order and the yellow focus ring on near-black | `accessibility.e2e.ts` |
| Project tabs reachable and usable by keyboard | `accessibility.e2e.ts` |
| 44 px touch targets | `accessibility.e2e.ts` (dashboard, vendors, projects, project vendors, staff, profile at 390 px) |
| Layout at a 640 px window (stands in for 200% zoom), no sideways page scrolling at 375, 390, 768, 1280 px | `accessibility.e2e.ts`, `pages.e2e.ts` |
| Reduced motion turns off animation | `accessibility.e2e.ts` |
| Phone menu and profile menu close on Escape and return focus; confirmation dialogs return focus | `top-navigation.test.tsx`, `profile-menu.test.tsx`, `ui-components.test.tsx` |
| Status pills carry words, not only colour | `status-pill.test.tsx`, `visual-system.test.tsx` |

### Manual checks

| # | Page and control | How to test | Pass when | Result |
|---|---|---|---|---|
| **Screen reader, desktop (NVDA with Chrome or Edge)** | | | | |
| S1 | Any signed-in page: landmarks and headings | NVDA: `D` (landmarks), `H` and `1` (headings) | The banner, main navigation ("Main") and main content are announced; each page has exactly one level 1 heading naming the page (the dashboard's is the greeting) | |
| S2 | Top bar | Tab through it | Each item is read as: "ICON, link"; section links with "current page" on the active one; "Search vendors and projects, search edit"; your name and role on the profile button with "collapsed/expanded" | |
| S3 | Breadcrumbs (vendor, project, import pages) | Read the line above the title | Read as a "Breadcrumb" navigation; the last item is announced as the current page; the "›" separators are not read | |
| S4 | Project page tabs | Read the tab row, move between tabs | Read as "Project areas" navigation, the selected tab as current page; after choosing a tab the new content is reachable directly below | |
| S5 | Tables (Projects, Vendors, Client finance, Import history) | NVDA table navigation (`Ctrl+Alt+arrows`) | Column headers are read with each cell; status pills are read as words ("Delayed", "In progress"); amounts are read in full | |
| S6 | Dashboard | Read from the top | Order is: greeting, date line, the four figures with their labels, the counts line, Project progress, then panels; every figure is read with what it counts | |
| S7 | Success messages (save a vendor note, archive and restore a project) | Perform the action, do not move focus | The message (for example "Vendor archived") is announced once, without moving focus | |
| S8 | Refused save (Add vendor with an invalid phone) | Submit the form | The error is announced; the field is reported as invalid with its message; typed values remain | |
| S9 | A part that fails to load ("Try again") | Stop the API (`Ctrl+C` in its terminal), open a project's Documents tab | The failure message is announced; "Try again" is a reachable button; after restarting the API, Try again loads the part | |
| S10 | Staff, "Manage <name>" | Expand and collapse it | Read as a collapsed/expanded disclosure; its forms become reachable only when expanded | |
| S11 | Filter chips (Projects) | Tab to them | "Active (n)" and "Archived (n)" are read as radio buttons in a group named "Show", with the checked one announced; the two filter chips as checkboxes with their states | |
| **Keyboard and focus (desktop, no mouse)** | | | | |
| K1 | Every page | Tab from the top to the end, then Shift+Tab back | Focus is always visible, moves in reading order, never lands on hidden content, and is never trapped | |
| K2 | Confirmation dialogs (archive a vendor, remove a vendor from a project, Switch user, remove picture) | Open with Enter; Tab inside; press Escape; reopen and confirm | Focus moves into the dialog; Tab stays inside it; Escape and Cancel close it and return focus to the button that opened it; the dialog's title and message are read | |
| K3 | Profile menu | Enter to open; Tab through; Escape | Opens under your name; Profile, Change password, Switch user and Sign out are reachable; Escape closes it and returns focus to the button | |
| K4 | Profile page, Password card | Activate Change password; complete the form; submit | The button reports expanded; focus can reach both fields; the result ("Password changed." or the reason) is announced | |
| K5 | Forms (Add project, Add vendor, Invite a staff member, Schedule work) | Complete each with the keyboard only, including dates and selects | Every field is reachable and labelled; the add form opens on request and takes focus (FR-010); leaving with typed changes asks for confirmation | |
| K6 | Global search | Type a vendor name; arrow or Tab to a result; Enter | Results are reachable; choosing one opens it; Escape or clearing closes the results | |
| **Real phones (Android with TalkBack; iPhone with VoiceOver if available)** | | | | |
| P1 | Top bar and Menu | Tap Menu; choose a section; reopen and close it | Opens under the bar with search at the top; closes on a choice; the Menu button reports expanded/collapsed | |
| P2 | Projects list chips | Swipe the chip row sideways; select chips | The chip row scrolls inside itself; the page never scrolls sideways; each chip is easy to tap without hitting its neighbour | |
| P3 | Lists as cards (Projects, Vendors, Client finance) | Scroll and read a card | Each card starts with the record's name; every value keeps its label; nothing is cut off | |
| P4 | Forms with date, file and number fields (Add project, Upload a document, Profile picture) | Fill and submit on the phone | The phone's own date picker, file picker and keyboard type appear; nothing is hidden behind the on-screen keyboard; the sticky Save bar does not cover the focused field | |
| P5 | Screen reader on the phone (TalkBack / VoiceOver) | Swipe through sign-in, dashboard and a project page | Every control is announced with its name and role in a sensible order; double-tap activates it | |
| P6 | Landscape orientation | Rotate on the dashboard and a project page | Content reflows; nothing is cut off or requires sideways scrolling | |
| **Browser zoom (desktop)** | | | | |
| Z1 | Every page at 200% (`Ctrl` and `+` until 200%) in Chrome or Edge | Use each page, including dialogs and menus | Nothing is lost or overlaps; no sideways page scrolling except inside wide tables; dialogs fit and can be scrolled; the top bar switches to the Menu button | |
| Z2 | Text-only zoom at 200% (Firefox: View, Zoom, Zoom text only) | Check dashboard, Projects, a project page and a form | Text grows without being clipped or overlapping, buttons still show their full labels | |
| Z3 | Text spacing (WCAG 1.4.12) | Apply a text-spacing bookmarklet (line height 1.5, letter spacing 0.12em, word spacing 0.16em) on the dashboard and a form | No text is cut off or overlaps | |

### Record

Reviewer: … Date: … Devices and browsers: … Assistive technology: … Issues found and their resolution: …

## Mock-up approval (T026, SET-26, VM-005-FR-042)

**Approved: Product Owner, 2026-12-02, boards 1 to 10 as published, with the provisional decisions below; Public Sans stays subject to the final side-by-side comparison (T036).** Mock-ups published 2026-12-02 as a private design canvas (https://claude.ai/artifact/1keXdkZRv8D3n2k6rjQThK): decisions (global search placement, Staff section, breadcrumbs, profile menu, typeface Public Sans, sign-in panel wording), vendor detail, profile, project board, dialogs and states, and five 390 pixel phone screens. Nothing without a screenshot is built until this approval is recorded here: approver, date, and any changes asked for.

### Screenshot rework, T027 to T033 (2026-12-02)

Built to the measurements in research R-08 and the approved boards. Style tests changed only where SET-26 supersedes them, each marked in the file: `contrast.test.ts` (the screenshots' yellow), `visual-system.test.tsx` (the sign-in wordmark on the near-black brand panel), `phone-layout.test.tsx` (counts as one wrapping line instead of tiles), `navigation-aids.test.tsx` (the `›` breadcrumb separator), `top-navigation.test.tsx` and `accessibility.e2e.ts` (the ICON wordmark; the new yellow focus ring). No behaviour assertion was removed.

Differences from the screenshots to show at the side-by-side sign-off (T036), none built as a deviation:

- Field edges use `#8c877b`, darker than the screenshots' border, because the lighter edge fails WCAG 1.4.11 (FR-024).
- The dashboard title stays "Dashboard"; the screenshot's "Good morning, Seema" greeting is not used.
- Tables with more approved columns than the screenshot (Projects has 11) scroll sideways inside their card rather than shrinking the text.
- On Staff, each person's password, contact, restore, revoke and history actions sit under "Manage" so the row matches 122654.
- The project page's side card shows the project summary; client finance figures appear there once VM-002 builds the board tab (approved board 4).
- The profile control shows the picture or the default avatar (VM-001-FR-032), not a yellow initial.

## Side-by-side comparison (T035, FR-043)

Captured 2026-12-02 by `web/e2e/capture.e2e.ts` (run with `CAPTURE_DIR` set; skipped in ordinary runs) against the built app with fictional stand-in data copying each screenshot's content (`web/e2e/poc-data.ts`); no server or database. Each image in `visual/` shows the original POC screenshot on the left and the VM-005 implementation on the right, at the screenshot's width (1150 px), at 1280 px and at 390 px. Pages without a screenshot are captured alone (`board2-*`, `board3-*`) for comparison with the approved mock-ups.

`web/e2e/screenshot-match.e2e.ts` runs with every `npm run e2e`: at 1280 by 800 it fails on an empty side band, a card taller than its content or an empty card, on every signed-in page (17 pages, all passing).

| POC screenshot | Page | Images |
|---|---|---|
| 122618 Sign-in | Sign-in | `visual/122618-sign-in-{1150,1280,390}.png` |
| 122654 Invite team | Staff | `visual/122654-staff-{1150,1280,390}.png` |
| 122724 Dashboard | Dashboard | `visual/122724-dashboard-{1150,1280,390}.png` |
| 122809 Projects list | Projects | `visual/122809-projects-{1150,1280,390}.png` |
| 122900 New project form | Add project | `visual/122900-add-project-{1150,1280,390}.png` |
| 123028 Project detail | Project page | `visual/123028-project-{1150,1280,390}.png` |
| 123103 BOM table | Client finance | `visual/123103-client-finance-{1150,1280,390}.png` |
| 123224 Client report | Documents | `visual/123224-documents-{1150,1280,390}.png` |
| Board 2 (mock-up) | Vendor detail | `visual/board2-vendor-detail-{1150,1280,390}.png` |
| Board 3 (mock-up) | Profile | `visual/board3-profile-{1150,1280,390}.png` |

## Visual sign-off (T036)

**Product Owner, 2026-12-02.** The Product Owner reviewed the side-by-side package (https://claude.ai/artifact/7JGwXy4sMNgXjDDDy7GvB8, round 2), found the visual direction good, authorised T036 and T037, and kept three changes made at their request: the Password card on Profile (board 3), the phone filter chips in one row that scrolls inside itself (board 8), and the dashboard greeting by India time (screenshot 122724). Every other difference was to be settled by the POC, the PRD, the constitution and the approved requirements, and recorded here. After the final consistency pass the images in `visual/` were captured again.

Deviations from the screenshots that remain, each required by an approved source (none was added for convenience):

| # | Deviation | Required by |
|---|---|---|
| 1 | Field edges are `#8c877b`, darker than the screenshots' border | WCAG 1.4.11 non-text contrast (VM-005-FR-024; constitution accessibility) |
| 2 | Amounts are exact (`₹57,00,000.00`), not shortened (`₹48.6 L`) | VM-006 amount exactness (DEV-08) |
| 3 | Tables with more approved columns than the screenshot scroll sideways inside their card (Projects has 11) | VM-005-FR-011 and the owning modules' fields; choosing which columns to drop is a product decision not taken |
| 4 | Staff: each person's password, contact, restore, revoke and history actions sit under "Manage" so the row matches 122654 | VM-001 staff actions kept (VM-005-FR-031) |
| 5 | The profile control shows the picture or the default avatar, not a yellow initial | VM-001-FR-032 |
| 6 | The add-project form opens below the list, not as its own page | VM-005-FR-010 (records before the add form) |
| 7 | The project page's side card shows the project summary; client finance figures join it when VM-002 builds the board tab | VM-005-FR-013; approved board 4; SET-17 |
| 8 | The vendor page's Documents section keeps its own list and upload form below the project cards, not board 2's compact card | Documents screens belong to VM-003 (VM-003-FR-028, its tasks T037 and T038) |
| 9 | Content the PRD has not approved stays out: Quotes, Money and Reports links, project codes, type, lead and stage, the Gantt chart, the bill of materials, client reports, WhatsApp sharing, Tally, SMS sign-in | DEV-01 to DEV-09 |

Public Sans is kept: it is the screenshots' typeface as measured (research R-08), so it is not a deviation.

The manual accessibility review (T020: screen reader, real phones, 200% browser zoom) was not carried out in this round and remains open; automated checks do not replace it.

## Final verification (T037, 2026-12-02)

Run on branch `vm-005-ui-ux-overhaul` with the guarded test database only (no development or pilot database, no migrations, no seeding):

| Check | Result |
|---|---|
| API tests (`npm test`, embedded guarded test database) | 93 files, 678 passed |
| Web tests | 56 files, 434 passed, 1 skipped (unchanged skip) |
| Script tests | 41 passed |
| Lint | clean |
| Typecheck (root and `web`) | clean |
| Production build (`web`; the API runs from TypeScript and has no build step) | built |
| Browser checks (`npm run e2e`): pages at 375, 390, 768 and 1280 px, keyboard order and focus, automated WCAG 2.0 to 2.2 A and AA rules, 44 px touch targets, 200% zoom layout, reduced motion, no dead space at 1280 by 800 | 150 passed (30 capture runs skipped by design) |
| Side-by-side capture (`CAPTURE_DIR` set) | 30 images in `visual/`, taken after the final consistency pass |
| Quickstart scenarios | covered by the rows above; the manual reviews are recorded in this file |
| `/speckit-converge` (feature directory `specs/005-ui-ux-overhaul`) | first pass appended T038 (Vendors filters in chip style, partial); after T038 a second pass converged with no findings |
| Relative links in `specs/` and `docs/` | 121 checked, all resolve |

Final consistency pass before these runs: 15 px body text and smaller label and value rows (R-08), empty-list messages at secondary size, card headings that wrap their note, plain record names on cards, chip-shaped Vendors filters (T038), and a shorter Vendors search placeholder that no longer clips.

Open after T037: the manual accessibility review (T020) by the Product Owner with a screen reader, real phones and 200% browser zoom. Automated checks do not replace it.

### Provisional design-direction decisions (Product Owner, 2026-12-02)

These set direction only. They are not approval of the mock-up boards; T026 stays open until the Product Owner has visually reviewed boards 1 to 10, and T027 to T033 do not start before that.

1. Search: a permanently visible search field on the right of the dark top bar on desktop.
2. Staff: a fourth navigation link, visible only to Administrators. Quotes, Money and Reports are not added.
3. Breadcrumbs: above the page title, consistent with the POC.
4. Profile menu: opens below the user's name and picture.
5. Typeface: Public Sans, subject to final visual comparison against the POC.
6. Sign-in panel: the ICON wordmark only, keeping the POC's split-panel direction. No invented tagline and no "Data hosted in India" statement.
