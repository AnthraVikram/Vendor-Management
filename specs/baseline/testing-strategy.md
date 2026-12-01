# Testing and acceptance strategy

## Rules

- Every acceptance scenario has an automated test, except visual and accessibility checks, which also need a documented manual review (constitution V). Business-rule tests are written first.
- Playwright is the approved browser functional and regression testing tool, for development and CI only (DEC-19; constitution II; PRD 12). It is not a production dependency.
- Existing tests are regression tests. One changes only when a requirement marked Superseded or Improved names the change, and the pull request says which.
- Tests run only on the guarded test database. No destructive command is run on development or real data.
- Each module keeps `verification.md`, mapping each scenario to its test. It is created in the module's first tasks.

## Layers

| Layer | Covers | Tool |
|---|---|---|
| Unit | Flags, money, status, completion, throttle, import rules | Vitest |
| API and integration | Every route: success, validation, role, stale state, archived | Vitest, Supertest |
| Database and migration | Migrations from empty and from existing data; constraints; restricted access | Vitest, guarded database |
| Permission and security | Each permission cell allowed and refused; signed out; revoked; throttle; headers; sessions | Supertest |
| Financial | Formula cases, append-only, reversals, concurrency, repeat submission, both routes | Vitest, Supertest |
| Documents | Content, size, access, archive, no deletion | Supertest |
| Import | Formats, limits, duplicates, expiry, repeat, failure | Supertest |
| Interface | Component behaviour, forms, states | Testing Library |
| End to end | Journeys below | Playwright |
| Visual and responsive | Screenshot widths, 1280, 768, 390, 375 | Playwright, plus documented manual visual review |
| Accessibility | WCAG 2.2 A and AA rules, keyboard, contrast, zoom | Contrast tests and Playwright automated checks, plus documented manual accessibility review |
| Operations | Build, deploy, backup, restore, rollback | Rehearsal with record |

Automated visual and accessibility checks supplement the manual reviews; they do not certify WCAG conformance. Playwright is added to the project as a development dependency when VM-005 is implemented, not before.

## End-to-end journeys

1. Administrator invites a staff member; the staff member receives the invitation by email or mobile, verifies it with a one-time code, completes account setup and sets a password, then signs in with their verified email or mobile number and password, changes their password and is later revoked (VM-001).
2. Import vendors, find one, assign it to a project and section.
3. Plan a timeline, record updates, see the dashboard change, record a delay.
4. Schedule overlapping work and price it.
5. Upload, archive and restore a document; confirm signed-out access is refused.
6. Office Team enters an advance; the Accountant verifies it; totals and balance change.
7. Quotation to approval to purchase order to final receipt, including a superseded approval and a reversal.
8. Complete, reopen and complete a project; completion and retention start follow.

## Pilot acceptance (PRD 10.2)

| # | Criterion | Evidence |
|---|---|---|
| 1 | Features inventoried, critical workflows verified | Traceability, `verification.md` files |
| 2 | No open critical data or permission defect | Defect list |
| 3 | Core workflows complete | Journeys 1 to 8 |
| 4 | Pages consistent and usable | Visual review G3 |
| 5 | Screenshots compared, deviations recorded | Decisions log |
| 6 | Loading, empty, validation, success and error states reviewed | State checklist |
| 7 | Sample data isolated | Environment record |
| 8 | Backup and restore tested | Restore record |
| 9 | Feedback route clear | Pilot guide |
| 10 | Rollback available | Rehearsal record |

## Regression gate for each pull request

Lint, typecheck, all tests, web build; permission tests for touched routes; financial reconciliation when 006 or 003 advances are touched; visual check of touched pages; `converge` reports Converged.
