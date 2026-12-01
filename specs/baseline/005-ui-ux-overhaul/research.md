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

- **Decision**: propose a system font stack matching the screenshots' weights for visual review; confirm or replace at gate G3 with ICON brand files when supplied (DEC-05).

## R-06 Status pills

- **Decision**: one pill component reading a fixed map from status to treatment, covering the VM-001/002/004 table, the VM-001 account table and the VM-006 financial table in FR-003. Labels come from the owning module; the component adds no state.
