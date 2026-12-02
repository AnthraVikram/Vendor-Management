# Implementation Plan: VM-002 Timelines & Delays

**Branch**: one implementation branch for VM-002 (constitution I; baseline commit approach is DEC-18) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: approved specification `specs/002-timelines-delays/spec.md` (version 1.0), PRD v1.2 and Constitution v2.2.0 when first written (2026-11-30); current governing versions: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20

**Status**: Pilot implementation plan. Roadmap stage 5, after the VM-005 pull request. Must land before VM-004's milestone views. Builds the Kanban board and list/timeline view itself, to VM-005's rules (SET-17).

## Summary

Replace milestone and activity timeline items with milestones and tasks: a Kanban board per project, task statuses Not Started, In Progress and Done with permanent history, milestone status and progress derived from non-archived tasks, project progress from the project's non-archived tasks (SET-18, SET-19), milestone-only target dates and overdue flags in IST, milestone-level vendor responsibility with several vendors, milestone vendor schedules with pricing, and delays and coordination issues at project, milestone or task level. Existing timeline data moves into the new model under SET-13 and DEC-23 with every original record preserved.

## Technical Context

**Language/Version**: TypeScript, Node 24 or later

**Primary Dependencies**: Express 4, Prisma 6, Zod 3, React 19, Vite 7. No new dependency

**Storage**: PostgreSQL 17; costing sheets in `FILE_STORAGE_DIR` (existing)

**Testing**: Vitest, Supertest, Testing Library; Playwright (added by the earlier VM-005 pull request) for the board journeys built here

**Target Platform**: current browsers (ASM-05); one server process

**Project Type**: web application (`api/`, `web/`)

**Performance Goals**: technical recommendation, not an approved requirement: a project board with 50 milestones and 500 tasks loads within 2 seconds ([research.md](research.md) R-05)

**Constraints**: append-only progress, delays and coordination issues; no legacy record deleted or rewritten; all dates in IST; server-side archive rules

**Scale/Scope**: hundreds of projects; tens of milestones and hundreds of tasks per project

## Constitution Check

*Gate before Phase 0 and after Phase 1: both pass.*

| Principle | Result |
|---|---|
| I Spec before code | Pass. Approved spec, migration fully decided (SET-13, DEC-23) |
| II Fixed stack | Pass. No new dependency |
| III Data rules | Pass. New tables with audit columns; additive migration; legacy tables kept unchanged; append-only history |
| IV Security | Pass. Server-side checks; costing sheets stay behind the authenticated route |
| V Tests and done | Pass. Spec §11 list and every scenario mapped to tests; migration rehearsal test |
| VI Simplicity | Pass. Status derived from tasks; no notification, dependency or Gantt feature |
| VII Visual reference | Pass. The board is built here to VM-005's rules; the project header, tabs and body match screenshot 123028 exactly and the board follows its approved mock-up (FR-063; SET-17, SET-26) |
| VIII Preserve | Pass. The approved migration replaces the workflow and keeps originals (constitution VIII example) |

## Project Structure

### Documentation

```text
specs/002-timelines-delays/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/http-api.md
└── tasks.md           # task list (/speckit-tasks, 2026-12-01)
```

### Source Code

```text
api/prisma/schema.prisma, api/prisma/migrations/   # new tables; legacy timeline tables unchanged
api/src/modules/milestones/                         # new: milestones, tasks, board, status, delays, issues
api/src/modules/schedules/routes.ts                 # schedules move to milestone level
api/src/lib/milestone-status.ts                     # new: derived status and progress (FR-025 to FR-031)
api/src/lib/timeline-flags.ts                       # replaced by milestone overdue rule (FR-033 to FR-038)
web/src/pages/project-board.tsx                     # new board; list/timeline view replaces project-timeline.tsx
api/tests, web/tests
```

**Structure Decision**: a new `milestones` API module beside the existing ones; the old `timeline` module becomes read-only for legacy records.

## Phases of work

1. **Schema**: milestones, milestone vendors, tasks, task status changes, milestone status changes, delay and issue targets, schedule milestone link, reconciliation flags ([data-model.md](data-model.md)).
2. **Rules**: derived milestone status and progress (archived tasks excluded; a milestone with no remaining non-archived tasks is Not Started, 0%; SET-19), project progress (archived tasks and tasks under archived milestones excluded, SET-18), overdue in IST, archive rules, vendor eligibility and link-removal clearing.
3. **API**: board, milestones, tasks, status moves, delays, coordination issues, schedules and pricing.
4. **Legacy migration** (SET-13, DEC-23): rehearsed on a copy of development data, then applied by migration.
5. **Web**: the board and list/timeline view, built in this pull request to VM-005's rules (VM-005-FR-013, FR-033 to FR-038; SET-17).

## Legacy records and reconciliation (DEC-33, decided)

No in-app reconciliation screen in the pilot. Reconciliation flags are stored, every legacy record stays readable through the read-only legacy timeline route, and the migration produces a report for the Product Owner (SET-13, DEC-23.3, DEC-23.4, DEC-33).

## Screenshot match (SET-26)

**Rule (SET-26, 2026-12-02)**: every screen MUST look like the uploaded POC screenshots in `docs/images/`: an exact match at the screenshot's width (1150 pixels), no dead space and the screenshots' density (VM-005-FR-005, FR-041). Only unapproved features are left out (the layout closes up), real data differs, and formats another approved specification requires are kept; any other difference needs the Product Owner's written approval before it is built. A screen without a screenshot is approved as a mock-up before it is built (VM-005-FR-042). A screen is complete only when its side-by-side comparison is signed off (VM-005-FR-043).

**This module's screens**: the project page header, tabs and two-column body match `123028`; the Kanban board and list/timeline view have no screenshot and follow mock-ups approved before they are built (the Gantt bars in `123028` stay out, DEV-06); milestone and task forms match `122900`; schedule and pricing tables match `123103` (FR-063).

## Dependencies

- **Uses** VM-001 projects, vendors, staff and history; VM-004 project links (a vendor must be linked to be responsible, VM-002-FR-005).
- **Provides** milestones, tasks, progress, overdue, responsibility, schedules and delays to VM-004 (dashboard, assignment status). The board itself is built in this module (SET-17).
- **Link removal** (the existing route) clears milestone responsibility through this module's function, wired in this module's pull request (T021; VM-002-FR-007, VM-004-FR-003).

## Migration strategy

Additive schema, then one data migration following VM-002 §16.1 exactly ([research.md](research.md) R-02). Legacy `timeline_items`, progress updates, date and responsibility changes stay unchanged. No history entry is rewritten. A rehearsal on a copy of development data produces the migration report and counts before any shared environment.

## Testing strategy

Spec §11 list, every migration rule (one test per SET-13 item and DEC-23 item), derived status edge cases, IST boundaries, concurrency of status moves, archive rules. See [quickstart.md](quickstart.md).

## Regression requirements

Schedule, pricing, costing-sheet, delay and coordination tests pass. Tests for superseded item behaviour (item deadlines, task overdue, missing update, manual status) are replaced and named in the pull request (VM-004 SC-005).

## Complexity Tracking

None.
