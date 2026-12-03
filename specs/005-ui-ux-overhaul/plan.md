# Implementation Plan: VM-005 UI/UX Overhaul

**Branch**: one implementation branch and one feature pull request for VM-005 (constitution I; SET-17; baseline commit approach is DEC-18) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: approved specification `specs/005-ui-ux-overhaul/spec.md` (version 1.0), PRD v1.2 and Constitution v2.2.0 when first written (2026-11-30); current governing versions: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20

**Status**: Pilot implementation plan. Roadmap stage 4 for the foundations; pages follow their modules.

## Summary

Give the whole application one consistent interface that looks exactly like the POC screenshots in `docs/images/` on desktop, tablet and phone, with no dead space (SET-26), without changing any business rule: colour tokens and components, status pills (including VM-001 account statuses and VM-006 labels), a top navigation bar replacing the sidebar, the profile control with picture, the project page shell and its existing tabs, forms, tables, feedback states, accessibility (WCAG 2.2 AA) and light progress cues. It also sets the rules that VM-002's Kanban board and keyboard task moves, VM-004's dashboard changes and VM-006's new finance screens follow; those screens are built in their own modules' pull requests (SET-17). Playwright is added as a development and CI dependency for browser checks; manual visual and accessibility reviews stay required (DEC-19, SET-16).

## Technical Context

**Language/Version**: TypeScript, Node 24 or later

**Primary Dependencies**: React 19, Vite 7. Playwright added as a development dependency only, with its accessibility checks (constitution II, SET-16). No new runtime dependency: drag and drop uses the browser's built-in drag events plus an action menu ([research.md](research.md) R-03)

**Storage**: none (presentation only)

**Testing**: Testing Library for components; Playwright for journeys, layout widths, screenshots and automated accessibility checks; documented manual visual and accessibility reviews (constitution V)

**Target Platform**: current Chrome, Edge, Safari and Firefox (ASM-05); widths 375, 390, 768 and 1280 (FR-026)

**Project Type**: web application (`web/`)

**Performance Goals**: no regression in page load; loading placeholders in the content's shape (FR-019)

**Constraints**: no business rule, permission, calculation or stored record changes (FR-031); every page reachable today stays reachable (SC-004); text-and-colour status (FR-025)

**Scale/Scope**: the pages that exist at delivery, including VM-001's new screens (invitation acceptance, recovery, profile); not the VM-002 board, which VM-002 builds (SET-17)

## Constitution Check

*Gate before Phase 0 and after Phase 1: both pass.*

| Principle | Result |
|---|---|
| I Spec before code | Pass. Approved spec with no open questions |
| II Fixed stack | Pass. Playwright is on the approved list (added in v2.2.0, unchanged in the current v2.2.1) for development and CI only; no runtime dependency added |
| III Data rules | Not affected. No stored data |
| IV Security | Pass. Controls show only to allowed roles; the server still decides (FR-032, FR-040) |
| V Tests and done | Pass. Component tests, Playwright checks and documented manual visual and accessibility reviews |
| VI Simplicity | Pass. Existing `web/src/ui` components restyled before any new one |
| VII Visual reference | Pass. Each screenshot page matches exactly at its width, proven by a signed-off side-by-side image; pages without a screenshot follow mock-ups approved before build (FR-005, FR-041 to FR-043; SET-26). DEV-10 to DEV-15 withdrawn |
| VIII Preserve | Pass. Behaviour, fields and messages kept (FR-011); style tests change only where FR-001, FR-003 or FR-006 supersede them |

## Project Structure

### Documentation (this module)

```text
specs/005-ui-ux-overhaul/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/ui-contract.md
└── tasks.md           # task list (/speckit-tasks, 2026-12-01)
```

### Source Code

```text
web/src/styles.css                     # tokens and component styles
web/src/ui/                            # shared components (pills, dialogs, menus, profile control, top bar)
web/src/badges.tsx                     # status pills (FR-003)
web/src/main.tsx                       # shell and top navigation
web/src/pages/                         # pages restyled module by module
web/tests/                             # Testing Library
web/e2e/                               # new: Playwright journeys, widths, accessibility
playwright.config.ts                   # new, development and CI only
```

**Structure Decision**: keep the existing `web/src` layout; add `web/e2e` and one Playwright configuration.

## Scope of the VM-005 pull request (SET-17)

One feature pull request at roadmap stage 4, after VM-001:

- **Shared foundations and rules**: tokens, components, status pills (all tables in FR-003), top navigation, profile control with picture or default avatar, forms, tables, dialogs, feedback states, confirmations, accessibility, progress cues, Playwright set-up.
- **Pages that exist at delivery**: vendors, projects, project page shell and existing tabs, dashboard, staff (with VM-001 account statuses), sign-in, invitation acceptance, recovery and profile (built by VM-001), import, documents and client finance, restyled to the rules.

## Screens built later by their own modules (SET-17)

| Screen | Built in | VM-005 rules it follows |
|---|---|---|
| Kanban board as the project's first tab, list/timeline view, milestone deep links | VM-002 pull request | FR-013, FR-033 to FR-039 |
| Dashboard milestone groups, "no overdue milestones" message | VM-004 pull request | FR-029, FR-038 |
| Document amount confirmation step and "Needs closing" list | VM-006 pull request | FR-003, FR-020, FR-040 |

Each of those pull requests is checked against VM-005's rules and its Playwright and manual reviews; VM-005 owns the rules, not the screens.

## Screenshot match (SET-26)

**Rule (SET-26, 2026-12-02)**: every screen MUST look like the uploaded POC screenshots in `docs/images/`: an exact match at the screenshot's width (1150 pixels), no dead space and the screenshots' density (VM-005-FR-005, FR-041). Only unapproved features are left out (the layout closes up), real data differs, and formats another approved specification requires are kept; any other difference needs the Product Owner's written approval before it is built. A screen without a screenshot is approved as a mock-up before it is built (VM-005-FR-042). A screen is complete only when its side-by-side comparison is signed off (VM-005-FR-043).

**What changes from the first pass** (the first pass recorded deviations instead of matching):

- **Layout and density** (FR-041): content fills the window with about 20 pixel side margins up to 1440 pixels, replacing the centred column; compact page header (title, one line of facts, actions on the right; the small label above titles goes); panels size to their content and sit side by side; empty lists collapse to one line; spacing, type sizes and gaps measured from the screenshots, not estimated.
- **Typeface** (ASM-02): the screenshots' typeface, identified in research R-08 and self-hosted as font files under `web/public/fonts/` (no new package; licence checked). 44 pixel phone targets come from padding, not a larger base size.
- **Pages matched one by one**: top bar with the ICON wordmark and the staff member's name beside the avatar (122809, 123028); two-panel sign-in, recovery and invitation acceptance (122618, tagline copy left out); dashboard (122724); lists with filter chips (122809); project header, tabs and two-column body (123028); forms (122900); staff (122654); finance, schedule and import tables (123103); history and document cards (123224).
- **Mock-ups first**: vendor detail, profile, the phone layout of every page, dialogs, loading, empty and error states, and the shared board components are shown as mock-ups and approved before they are built. The same approval round lists the approved features the screenshots do not show (global search in the top bar, the Staff section, breadcrumbs placement, the profile menu) for the Product Owner to place.
- **Proof**: a Playwright capture with stand-in data copying each screenshot's content puts the screenshot and the built page side by side at 1150 and 390 pixels in `verification.md`; a Playwright check fails on an empty side band or stretched panel at 1280 by 800 (SC-006).

## Dependencies

Consumes VM-001 to VM-004 and VM-006 data and rules; changes none. DEC-04 is decided (SET-26): pages without a screenshot are approved as mock-ups before they are built. DEC-05 (brand files) is needed for production; until then the screenshots' ICON wordmark is used.

## Migration strategy

None. No stored data.

## Testing strategy

Component tests for every pill, control and state; Playwright for the journeys in [testing-strategy.md](../testing-strategy.md), each page at its widths, keyboard-only navigation and automated accessibility checks (keyboard task moves are tested in VM-002's pull request, SET-17); side-by-side images of every screenshot page signed off by the Product Owner, mock-ups approved before build, and a recorded manual accessibility review (SC-001, SC-002, SC-006).

## Regression requirements

Every existing behaviour test passes. Style tests (`visual-system`, `contrast`, `staff-nav`, `phone-layout`) change only where FR-001, FR-003 or FR-006 supersede them, named in each pull request.

## Complexity Tracking

None.
