# Quickstart: validating VM-005

## Prerequisites

`npm ci`. Playwright and its browsers are installed in the VM-005 pull request (development and CI only).

## Automated checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
```

Playwright browser checks run with the project's Playwright command once it exists; they never use the development or pilot database.

## Scenarios to see pass

| Scenario | Spec reference | Expected result |
|---|---|---|
| Every page at 375, 390, 768 and 1280 pixels | FR-026 | No sideways scrolling |
| Each screenshot page at its width | FR-005, SC-001 | Compared; deviations recorded as DEV entries |
| Keyboard-only: navigate, open a project and its tabs | FR-024 | Every step works with visible focus |
| Office Team and Accountant navigation | FR-006, FR-032 | No Staff item or staff controls |
| Each status shown with its own text and treatment | FR-003 | Matches the three tables |
| One page part fails | FR-023 | That part says so and offers retry |
| Automated accessibility checks | SC-002 | No WCAG 2.2 A or AA violation reported |
| Manual visual and accessibility reviews | SC-001, SC-002 | Recorded; no unresolved issue |

Board scenarios (moving a task by keyboard and touch, a failed move, "All tasks done"; FR-028, FR-034 to FR-037) are verified in the VM-002 pull request, which builds the board to these rules (SET-17).

UI contract: [contracts/ui-contract.md](contracts/ui-contract.md).
