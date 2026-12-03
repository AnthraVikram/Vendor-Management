# Research: VM-005 UI/UX Overhaul

## R-01 Browser testing (DEC-19, SET-16)

- **Decision**: Playwright as a development dependency, run locally and in CI against the built web app with a stubbed or test API. Automated accessibility checks run in Playwright; they supplement the recorded manual review and certify nothing.
- **Rationale**: approved in constitution v2.2.0 Principle II and PRD v1.2 section 12, both unchanged in the current governing versions (Constitution v2.2.1, PRD v1.3). Installed in the VM-005 pull request, not before.

## R-02 Colour tokens and contrast

- **Decision**: one set of CSS custom properties in `styles.css` (near-black, warm off-white, white cards, grey borders, yellow accent, and the four status treatments). Yellow is never body text on a light background. Contrast pairs are checked by the existing `contrast.test.ts`.
- **Rationale**: FR-001, FR-024; the existing stylesheet already uses tokens.

## R-03 Drag and drop (rule for the board VM-002 builds, SET-17)

- **Decision**: the browser's built-in drag events for pointer devices, plus an action menu on every card offering the other two statuses, operable by keyboard and touch (FR-034, FR-037). A failed save returns the card.
- **Alternatives considered**: a drag-and-drop library (a new runtime dependency); the action menu already covers keyboard and touch.

## R-04 Top navigation

- **Decision**: one level: Dashboard, Projects, Vendors and, for Administrators, Staff (FR-006). At phone width a menu button opens the same items, closes on selection and Escape, and returns focus (FR-009).

## R-05 Fonts (ASM-02)

- **Decision**: propose a system font stack matching the screenshots' weights for visual review; confirm or replace at gate G3 with ICON brand files when supplied (DEC-05). Superseded by R-08 (SET-26).

## R-06 Status pills

- **Decision**: one pill component reading a fixed map from status to treatment, covering the VM-001/002/004 table, the VM-001 account table and the VM-006 financial table in FR-003. Labels come from the owning module; the component adds no state.

## R-07 Accessibility checker and browser set-up (T002)

- **Decision**: `@playwright/test` and `@axe-core/playwright` as `web` development dependencies only. DEC-19 approved Playwright "with an accessibility checker"; axe-core is that checker, run with the WCAG 2.0, 2.1 and 2.2 A and AA rule tags. Browser checks run Chromium against the built app (`vite preview`) with every `/api` call answered in the browser by `web/e2e/fixtures.ts`, so no database is touched. Files are named `*.e2e.ts` so Vitest ignores them. CI installs Chromium with its system libraries (`--with-deps`) because the job runs in the `node:24` container.
- **Rationale**: no runtime dependency is added (constitution II); the checks supplement the manual reviews and certify nothing.
- **Root size**: the root font size moves from 15 px to 16 px so the existing 2.75rem phone touch targets measure 44 px (FR-027).

## R-08 Screenshot measurements and typeface (T025, SET-26)

Measured from the eight screenshots in `docs/images/` (each about 1150 by 620 to 750 pixels, at 100% zoom, with a one or two pixel window frame). These values are the layout tokens; "about" means within one or two pixels.

- **Typeface**: Public Sans. Rendered candidates (Archivo, Public Sans, Inter, Work Sans, Schibsted Grotesk) were overlaid on the screenshot text: Public Sans matches the project meta line exactly (the same 349 by 9 pixel ink box at 12 pixels) and gives the best title match (22 pixels, bold). SIL Open Font License; self-hosted as the variable font, latin and latin-ext subsets (the latter carries the rupee sign), from `@fontsource-variable/public-sans` 5.2.7, in `web/public/fonts/` with its licence. No package added (constitution II).
- **Colours**: page `#f5f4f0`; card and divider border `#e4e1d8`; near-black `#111111` (top bar, primary buttons, selected chip); yellow `#f5c400` (current section underline, tile top edge, highlighted row lines, the focus or attention ring); white cards.
- **Top bar**: 51 pixels tall; wordmark (yellow 26 pixel square with "I", then "ICON" in bold capitals) at the left margin; section links 15 pixels, muted grey, the current one white with a 2 pixel yellow underline; at the right the staff member's name, then a 26 pixel yellow circle with the initial or picture.
- **Page margins**: about 18 pixels left and right at every width up to the screenshot width; content fills the rest. No centred column.
- **Page header**: breadcrumb 12.5 pixels (when present), title 22 pixels bold, one line of facts 12.5 pixels grey beneath, actions on the right aligned with the title; about 20 pixels from the bar to the breadcrumb or title, about 16 pixels from the header to the first card.
- **Cards**: white, 1 pixel `#e4e1d8` border, about 8 pixel radius, no visible shadow, about 15 pixel padding; 12 pixel gap between cards in a row and between rows.
- **Figure tiles** (dashboard): four in one row, each about 106 pixels tall with a 4 pixel yellow top edge; label 12.5 pixels grey, value 22 pixels bold, one line of detail 12 pixels.
- **Tables**: in one card; header row about 45 pixels with 11.5 pixel grey labels in sentence case; body rows 40 pixels, 15 pixels text, 1 pixel `#e4e1d8` dividers; a highlighted row has 2 pixel yellow lines above and below; status pills 11 pixels semibold, soft fill, no border.
- **Controls**: buttons and inputs 38 pixels tall, 8 pixel radius; primary near-black with white text, secondary white with the border colour; filter chips 31 pixels tall, fully rounded, white with the border colour, the selected chip near-black with white text.
- **Phone**: no screenshot; 390 pixel layouts are the same patterns stacked (VM-005-FR-042), approved as mock-ups in T026. Touch targets reach 44 pixels by padding (FR-027).
