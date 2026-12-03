# Implementation Plan: VM-006 Client Financial Management

**Branch**: one implementation branch for VM-006 (constitution I; baseline commit approach is DEC-18) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: approved specification `specs/006-client-financial-management/spec.md` (version 1.0), PRD v1.2 and Constitution v2.2.0 when first written (2026-11-30); current governing versions: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20

**Status**: Pilot implementation plan. Roadmap stage 6, after VM-003 and VM-004.

## Summary

Prove the existing client finance rules and figures, and add the three approved additions: the reviewer's document amount confirmation before approving a quotation revision or verifying a purchase order (FR-049); the "Needs closing: approval superseded" list for Submitted orders on a superseded approval (FR-031); and a restricted database account for the running application that cannot change or delete financial records, their decisions, attachment records or history (FR-047). Every existing advance, receipt and total stays identical (SC-004).

## Technical Context

**Language/Version**: TypeScript, Node 24 or later

**Primary Dependencies**: Express 4, Prisma 6, Zod 3, React 19, Vite 7. No new dependency

**Storage**: PostgreSQL 17; attachments are VM-003 documents

**Testing**: Vitest, Supertest, Testing Library; the restricted account is tested on the guarded test database

**Target Platform**: current browsers (ASM-05); one server process

**Project Type**: web application (`api/`, `web/`)

**Performance Goals**: project client finance within 2 seconds

**Constraints**: append-only records; exact decimals, no rounding; GST-inclusive amounts with no tax calculation; no change to another module's permissions (FR-002)

**Scale/Scope**: one quotation per project; tens of receipts and orders per project

## Constitution Check

*Gate before Phase 0 and after Phase 1: both pass.*

| Principle | Result |
|---|---|
| I Spec before code | Pass. Approved spec, no open product question |
| II Fixed stack | Pass. No new dependency |
| III Data rules | Pass. One new append-only table for confirmations; `DECIMAL(15,2)`; corrections stay reversing or superseding entries |
| IV Security | Pass. Server checks per the permissions table; restricted database account added |
| V Tests and done | Pass. Calculation cases, every permission cell, concurrency, repeat submission, restricted account |
| VI Simplicity | Pass. The restricted account is access rights plus one script, no triggers |
| VII Visual reference | Pass. New finance screens are built here to VM-005's rules and match screenshot 123103 exactly (FR-050; SET-17, SET-26) |
| VIII Preserve | Pass. Existing records and totals unchanged; superseded assertions named (SC-005) |

## Project Structure

### Documentation

```text
specs/006-client-financial-management/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/http-api.md
└── tasks.md           # task list (/speckit-tasks, 2026-12-01)
```

### Source Code

```text
api/src/modules/client-finance/quotations.ts       # approval needs the confirmation (FR-022, FR-049)
api/src/modules/client-finance/purchase-orders.ts  # verification needs it (FR-027, FR-049); superseded list (FR-031)
api/src/modules/client-finance/view.ts             # awaiting list and "Needs closing" list (FR-031, FR-045)
api/prisma/schema.prisma, api/prisma/migrations/   # confirmation table
api/scripts/restricted-role.sql (or .ts)           # restricted account (FR-047), run per environment
web/src/pages/client-finance/                       # confirmation step, built to VM-005's rules (SET-17)
```

**Structure Decision**: change the existing client-finance module; one script for database access rights.

## Phases of work

1. Map every scenario and the calculation cases to existing tests; add missing ones.
2. Document amount confirmation (FR-049): schema, approval and verification paths, entry verified on entry, the document attached in the same transaction when supplied with the request, refusal on missing or mismatched confirmation, history.
3. "Needs closing: approval superseded" list (FR-031).
4. Restricted database account (FR-047) with its explicit update and delete allowlist and default-deny for everything else ([research.md](research.md) R-02), and its tests; deployment applies it (VM-PILOT-FR-006).

The confirmation step and the "Needs closing" list are built in this pull request to VM-005's rules (VM-005-FR-003, FR-020, FR-040; SET-17).

## Screenshot match (SET-26)

**Rule (SET-26, 2026-12-02)**: every screen MUST look like the uploaded POC screenshots in `docs/images/`: an exact match at the screenshot's width (1150 pixels), no dead space and the screenshots' density (VM-005-FR-005, FR-041). Only unapproved features are left out (the layout closes up), real data differs, and formats another approved specification requires are kept; any other difference needs the Product Owner's written approval before it is built. A screen without a screenshot is approved as a mock-up before it is built (VM-005-FR-042). A screen is complete only when its side-by-side comparison is signed off (VM-005-FR-043).

**This module's screens**: finance tables match `123103`; the document amount confirmation step is a dialog with no screenshot and follows its approved mock-up; the "Needs closing" list matches `122809`; exact amounts stay (DEV-08) (FR-050).

## Dependencies

VM-001 (identity, projects, history), VM-003 (documents and the advance journey). Provides figures to VM-003, VM-004 and, later, VM-010. VM-005 sets the label treatments (SYNC-01 resolved).

## Migration strategy

One additive migration for the confirmation table. The restricted account is applied by a script after migrations, per environment, and is safe to run again; migrations keep their own credentials.

## Testing strategy

The spec's test scenarios: calculation cases, every permission cell, concurrent review, repeat submission through both routes, archived-project corrections, supersede chains, attachments in each state, future-dated receipts at the IST boundary, receipts before approval, the confirmation in every path, and the restricted account refusing update and delete on each protected table while every workflow passes.

## Regression requirements

All existing finance tests pass, except assertions directly superseded by FR-031 and FR-049, replaced and named in the pull request (SC-005).

## Complexity Tracking

None.
