# Cross-specification dependency review

> **Superseded where misleading (2026-11-30).** Historical reference only. Its findings and requirement numbers predate the approved VM-001 to VM-003 rewrites and the 2026-11-30 cross-specification audit. The approved PRD v1.1, Constitution v2.1.0, the ten specifications and [decisions.md](decisions.md) govern.

## Method

- A script read every requirement tag, every historical requirement, the PRD, the Prisma schema, the API routes and the task lists, and checked the items below.
- Each specification, plan and task list was then read for rules that conflict, following the Spec-Kit analyze checks: duplication, ambiguity, underspecification, constitution alignment, coverage and inconsistency.
- Spec-Kit's prerequisite check was run for each module without saving its context.

This is the author's review. It is not a substitute for the owner's, and the interactive Spec-Kit commands were not run one by one for each module.

## Automated results

| Check | Result |
|---|---|
| Historical requirements with exactly one new owner | 264 of 264 |
| Historical user stories with an owner | 37 of 37 |
| PRD requirements covered | 17 of 17 |
| Duplicate, missing or misnumbered requirement IDs | None |
| References to missing requirements, decisions, assumptions, deviations or files | None |
| Data models with exactly one owner | 42 of 42 |
| Routes with an owning module | All |
| Pilot requirements in 001 to 006 with at least one task | All |
| File paths named in tasks that do not exist and are not marked new | None |
| Existing test files assigned to a module | All |
| Spec-Kit prerequisites for 001 to 006 | Pass |
| Spec-Kit prerequisites for 007 to 010 | Stop at "plan.md not found", as intended |

## Dependencies

| Module | Needs | Build order |
|---|---|---|
| 001 | None | 1 |
| 005 | 001 | 2 |
| 004 | 001, 002 data, 006 figures (exist) | 3 |
| 002 | 001, 004 links (exist) | 3 |
| 003 | 001, 006 rules (exist) | 3 |
| 006 | 001, 003 documents (exist) | 4 |
| Pilot | 001 to 006 | 5 |
| 008 | 001, 003, 004, tax basis (DEC-08) | Deferred |
| 007 | 008, tax basis (DEC-08) | Deferred |
| 009 | 006; later 007 and 008 | Deferred |
| 010 | 004, 006; later 007 to 009 | Deferred |

### Mutual dependencies

| Pair | Why | Resolution |
|---|---|---|
| 002 and 004 | 002 needs links; 004 reads items | Both exist. Neither writes the other's records except the one clearing rule (VM-002-FR-003, VM-004-FR-003) |
| 003 and 006 | Journey uses rules; attachments use documents | 006 owns rules; 003 owns documents |
| 001 and 003 | Vendor form uses the phone rule; import uses vendor rules | One rule (VM-003-FR-011), one vendor definition (001) |
| 001 and 004 | The project directory shows progress, health and counts owned by 004 | 001 lists; 004 calculates |
| 009 with 007 and 008 | Tax rules needed by both; compliance reads both | Decide the tax basis first (DEC-08). It needs no build |

None blocks the pilot because every pilot module already exists.

## Findings and resolutions

| ID | Finding | Severity | Status |
|---|---|---|---|
| X-01 | First draft made both advance routes identical. Code and a passing test keep the older route for reviewers | High | Corrected (SET-11, VM-003-FR-017, VM-006-FR-048) |
| X-02 | An existing test asserts that a project created as Completed has no completion date | High | VM-001-FR-026 names the one assertion it replaces |
| X-03 | Database triggers would break the test reset, which deletes rows | High | Restricted role chosen instead |
| X-04 | Feature 005 required yellow primary buttons and a black sidebar; the POC shows black buttons and a top bar | Medium | Superseded by VM-005-FR-001 and FR-006 |
| X-05 | Principle V needs automated tests for layout and visual scenarios that current tools cannot run | High | **Open**: DEC-19 |
| X-06 | Principle I and the `converge` gate do not fit a combined documentation pull request, or a large module 005 in one pull request | Medium | **Resolved**: DEC-18 decided 2026-12-01 (separate documentation-only baseline change) |
| X-07 | Pilot requirements are owned by the roadmap and have no plan or task list yet. Principle I requires both before that work starts | Medium | **Open**: to be written as a pilot plan once DEC-15 is known. The build step and sample data could be planned sooner |
| X-08 | Staff account changes are not in history | Medium | **Open**: DEC-20 |
| X-09 | The constitution requires FR IDs in every spec; 007 to 009 have none and 010 only partly | Medium | Proposed FR-18 to FR-21, not applied |
| X-10 | PRD 9.6 says "project closure"; the owner's rule says marked Completed, restarting after reopening | Low | Applied as SET-06. The PRD wording is not contradicted |
| X-11 | Document classes are undefined | Low | DEC-03. Nothing can be deleted meanwhile |
| X-12 | "Quotation" and "purchase order" mean different things in 006, 007 and 008 | Medium | Terms fixed in [architecture.md](architecture.md) |
| X-13 | The PRD says BOM; module 008 says BOQ | Low | DEC-10 |
| X-14 | The PRD header still says draft | Low | Not changed; the owner has stated it is approved |
| X-15 | The new specs have fewer acceptance scenarios (125 in 001 to 006) than the historical ones (367) | Medium | Historical scenarios keep their tests as regression. `verification.md` must not drop any |

## Consistency by theme

| Theme | Result |
|---|---|
| Roles | Three roles throughout; one permissions table per module; 006 is the only module with reviewer rules |
| Money | One type, one currency, exact; client and vendor separate; formulas only in 006 |
| History | Stored by 001, written by every module in the same save |
| Archive and deletion | No deletion anywhere. Archived-project rules differ only where stated (002, 006) |
| Dates | India Standard Time; completion derived in 001 and used by 003 |
| Retention | Only in 003; matches PRD 9.6 and the constitution |
| Deferred scope | No pilot requirement depends on 007 to 010 |
| Screenshots | No unapproved feature is required; nine deviations recorded |

## Readiness

| Module | Specification | Plan and tasks | Waiting for |
|---|---|---|---|
| 001 | Complete | Complete | Owner review |
| 002 | Complete | Complete | Owner review |
| 003 | Complete | Complete | Owner review |
| 004 | Complete | Complete | Owner review |
| 005 | Complete | Complete, with browser checks open | Owner review, DEC-19 |
| 006 | Complete | Complete | Owner review |
| Pilot | Requirements complete | Not written | DEC-15 |
| 007 | Boundary only | None | DEC-06 to DEC-09, FR-18 |
| 008 | Boundary only | None | DEC-08, DEC-10 to DEC-12, FR-19 |
| 009 | Boundary only | None | DEC-08, DEC-13, FR-20 |
| 010 | Boundary only | None | DEC-14, FR-21 |
