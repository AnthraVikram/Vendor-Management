# Implementation Plan: VM-005 UI/UX Overhaul

**Branch**: one implementation branch and one feature pull request for VM-005 (constitution I; SET-17; baseline commit approach is DEC-18) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: approved specification `specs/baseline/005-ui-ux-overhaul/spec.md` (version 1.0), PRD v1.2 and Constitution v2.2.0 when first written (2026-11-30); current governing versions: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20

**Status**: Pilot implementation plan. Roadmap stage 4 for the foundations; pages follow their modules.

## Summary

Give the whole application one consistent interface that follows the POC screenshots on desktop, tablet and phone, without changing any business rule: colour tokens and components, status pills (including VM-001 account statuses and VM-006 labels), a top navigation bar replacing the sidebar, the profile control with picture, the project page shell and its existing tabs, forms, tables, feedback states, accessibility (WCAG 2.2 AA) and light progress cues. It also sets the rules that VM-002's Kanban board and keyboard task moves, VM-004's dashboard changes and VM-006's new finance screens follow; those screens are built in their own modules' pull requests (SET-17). Playwright is added as a development and CI dependency for browser checks; manual visual and accessibility reviews stay required (DEC-19, SET-16).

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
| VII Visual reference | Pass. Each screenshot page compared at its width; deviations recorded as DEV entries (FR-005) |
| VIII Preserve | Pass. Behaviour, fields and messages kept (FR-011); style tests change only where FR-001, FR-003 or FR-006 supersede them |

## Project Structure

### Documentation (this module)

```text
specs/baseline/005-ui-ux-overhaul/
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

## Dependencies

Consumes VM-001 to VM-004 and VM-006 data and rules; changes none. DEC-04 (layouts without a screenshot) and DEC-05 (brand files) are needed at visual review (gate G3), not for this plan.

## Migration strategy

None. No stored data.

## Testing strategy

Component tests for every pill, control and state; Playwright for the journeys in [testing-strategy.md](../testing-strategy.md), each page at its widths, keyboard-only navigation and automated accessibility checks (keyboard task moves are tested in VM-002's pull request, SET-17); a recorded manual visual review against the screenshots and a recorded manual accessibility review (SC-001, SC-002).

## Regression requirements

Every existing behaviour test passes. Style tests (`visual-system`, `contrast`, `staff-nav`, `phone-layout`) change only where FR-001, FR-003 or FR-006 supersede them, named in each pull request.

## Complexity Tracking

None.
