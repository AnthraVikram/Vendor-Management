# Implementation Plan: VM-003 Import, Documents & Advances

**Branch**: one implementation branch for VM-003 (constitution I; baseline commit approach is DEC-18) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: approved specification `specs/baseline/003-import-documents-advances/spec.md` (version 1.0), PRD v1.2 and Constitution v2.2.0 when first written (2026-11-30); current governing versions: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20

**Status**: Pilot implementation plan. Roadmap stage 5.

## Summary

Prove the existing vendor import, documents and client advance journey against the approved scenarios, and add the one missing rule: a derived ordinary-document retention start from the project's completion date (VM-003-FR-025, VM-001-FR-055). No deletion, purge or clean-up exists or is added (FR-023, FR-024). Advance rules stay in VM-006 (FR-018, FR-020).

## Technical Context

**Language/Version**: TypeScript, Node 24 or later

**Primary Dependencies**: Express 4, Prisma 6, Zod 3, multer, exceljs, React 19, Vite 7. No new dependency

**Storage**: PostgreSQL 17; documents in `FILE_STORAGE_DIR`

**Testing**: Vitest, Supertest, Testing Library

**Target Platform**: current browsers (ASM-05)

**Project Type**: web application (`api/`, `web/`)

**Performance Goals**: a 1,000-row import previewed and confirmed with every row accounted for (SC-001)

**Constraints**: nothing deleted; documents only through the authenticated route; content checked by bytes, not names

**Scale/Scope**: imports up to 1,000 rows and 25 MB; documents up to 25 MB

## Constitution Check

*Gate before Phase 0 and after Phase 1: both pass.*

| Principle | Result |
|---|---|
| I Spec before code | Pass. Approved spec; F-01 reference corrected |
| II Fixed stack | Pass. No new dependency |
| III Data rules | Pass. No schema change; documents archived, never deleted |
| IV Security | Pass. Authenticated document route; content checks; private previews |
| V Tests and done | Pass. Spec §10 list mapped to tests |
| VI Simplicity | Pass. Retention start is one derived function, no stored column, no clean-up job |
| VII Visual reference | Import and document pages by VM-005 |
| VIII Preserve | Pass. Behaviour kept; the seven-year rule is replaced as approved (FR-021) |

## Project Structure

### Documentation

```text
specs/baseline/003-import-documents-advances/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/http-api.md
└── tasks.md           # task list (/speckit-tasks, 2026-12-01)
```

### Source Code

```text
api/src/modules/vendor-imports/routes.ts    # verified, unchanged
api/src/modules/documents/routes.ts         # verified, unchanged
api/src/modules/client-advances/routes.ts   # verified; rules from VM-006
api/src/lib/retention.ts                    # new: retention start (FR-021, FR-025, FR-026)
api/tests, web/tests
```

**Structure Decision**: existing modules unchanged; one new library function.

## Phases of work

1. Map every acceptance scenario and spec §10 item to existing tests; add missing ones (archived-vendor phone duplicates, alternate phone, every file type mismatch, route parity for reviewers, Office Team refusal on the older route).
2. Add the retention-start function and its tests, using VM-001's completion date.

## Dependencies

VM-001 (vendor rules, projects, completion date FR-055, history), VM-006 (all advance rules and financial document links), VM-005 (presentation). VM-001's completion-date work lands first.

## Migration strategy

None.

## Testing strategy

Spec §10: repeated confirmation, concurrent duplicates, preview expiry and cleanup, content mismatch for each type, reviewer route parity, Office Team refusal, retention start for completed, reopened, recompleted, created-as-Completed and unknown projects, vendor-level retention, no deletion route, archived document still attached to a financial record.

## Regression requirements

All existing import, document and advance tests pass unchanged.

## Complexity Tracking

None.
