# Current-state assessment

> **Superseded where misleading (2026-11-30).** Historical reference only. Its "Handled by" references to VM-001 requirement numbers come from the 2026-11-24 draft and no longer match approved VM-001. The approved PRD v1.1, Constitution v2.1.0, the ten specifications and [decisions.md](decisions.md) govern.

Assessed on 2026-11-24 at commit `0222d0c` with uncommitted documentation and CSS changes present.

## Baseline results

| Check | Result |
|---|---|
| Lint, typecheck | Pass |
| API tests | 539 passed, 77 files |
| Web tests | 372 passed, 1 skipped, 49 files |
| CI | Lint, typecheck and tests on pull requests; no build step |
| Branches | None ahead of `main`; `main` equals `origin/main` |

Tests run only against an embedded or CI database that carries a marker. `DATABASE_URL` is ignored.

## What exists

| Area | State |
|---|---|
| Access | Email and password, signed cookie sessions, three roles, last-Administrator protection |
| Directories | Vendors and projects with search, filters, sort, paging, archive and restore |
| Project work | Links, past assignments, sections, timeline, flags, delays, issues, schedules, prices |
| Import | Preview, duplicates, single confirmation, history |
| Documents | Content-checked, 25 MB, authenticated, no delete route |
| Client finance | Advances, receipts, quotations, approvals, purchase orders, balance, attachments, history |
| Dashboard and search | Deadline groups, attention list, counts, money tiles, activity, global search |
| Interface | Black, yellow and white tokens, left sidebar, breakpoints at 1023 and 700 pixels |

42 models, 6 migrations, none dropping a table or column. Audit fields are on every model. Money is `Decimal(15,2)`.

## Safeguards to keep

- Server-side permissions and schema validation on every route.
- Append-only records, protected by code, by `append-only.test.ts` and by restricting foreign keys.
- Document content checks, authenticated downloads, no deletion.
- Test database guard and reset guard.
- Row locks for state-dependent actions.

## Classification

| Class | Items |
|---|---|
| Existing and working | Everything in PRD section 5 covered by passing tests |
| Existing, incomplete | Historical task lists: 001 has 94 unticked tasks although built; 002 and 004 have two each. One skipped web test (`vendor-form.test.tsx`) |
| Existing, needs improvement | Items in the next table |
| Missing, required by the PRD | Pilot environment, tested backup and restore, build step, visual overhaul |
| Future | 007 to 010 and PRD section 11 |
| Needs owner approval | [decisions.md](decisions.md) |

## Gaps and where they are handled

| Gap | Evidence | Handled by |
|---|---|---|
| No limit on failed sign-ins | `api/src/modules/auth/routes.ts` | VM-001-FR-002 |
| Unknown email does less work than a wrong password | Same file: cost 4 against 10 | VM-001-FR-003 |
| Own password change leaves other sessions open | Same file | VM-001-FR-004 |
| No security headers found | `api/src/app.ts` | VM-001-FR-006, VM-PILOT-FR-005 |
| A project created as Completed has no completion date | `api/src/modules/projects/routes.ts` | VM-001-FR-026 |
| Directories load every match, then page | `api/src/lib/list-query.ts` | VM-001-FR-030 |
| Financial history is not protected from direct database change | No triggers or restricted account | VM-006-FR-047 |
| Staff account changes are not in history; only the last editor is kept | `api/src/modules/staff/routes.ts` | DEC-20 |
| A screen component is used only by tests | `web/src/pages/advances-section.tsx` | Left alone; later tidy-up |
| No deployment set-up, build step or restore proof | Repository | VM-PILOT-FR-001 to FR-009 |
| Interface differs from the POC | Sidebar, yellow primary buttons, cooler background | 005 |
| No browser-level tests | Test tools | DEC-19 |
| Stale style comment ("navy") and "studioflow" test marker | `styles.css`, `test-db-guard.ts` | Cosmetic. Left alone |

## Not assessed

The running interface was not inspected by eye. Permissions were read from code and tests, not exercised route by route; that is the first task of each module. Dependency vulnerabilities were not scanned.
