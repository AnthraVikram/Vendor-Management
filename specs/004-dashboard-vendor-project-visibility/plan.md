# Implementation Plan: VM-004 Dashboard & Vendor/Project Visibility

**Branch**: one implementation branch for VM-004 (constitution I; baseline commit approach is DEC-18) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: approved specification `specs/004-dashboard-vendor-project-visibility/spec.md` (version 1.0), PRD v1.2 and Constitution v2.2.0 when first written (2026-11-30); current governing versions: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20

**Status**: Pilot implementation plan. Roadmap stage 5. The milestone-based parts follow VM-002.

## Summary

Keep project links, past links, sections and section assignments as built, and move every milestone-based figure onto VM-002's model: assignment status from a vendor's milestones (FR-011), project progress from VM-002 (FR-016), the project overview (FR-018), directory figures for VM-001 (FR-031), dashboard milestone groups and filters (FR-019, FR-020), the attention list (FR-022) and the recent delays and issues (FR-021). Remove the Missing update list and all task-level dates (FR-032). Link removal also clears the vendor's milestone responsibility (FR-003). Money tiles keep VM-006's figures and visibility (FR-025).

## Technical Context

**Language/Version**: TypeScript, Node 24 or later

**Primary Dependencies**: Express 4, Prisma 6, Zod 3, React 19, Vite 7. No new dependency

**Storage**: PostgreSQL 17; no new table or column

**Testing**: Vitest, Supertest, Testing Library

**Target Platform**: current browsers (ASM-05)

**Project Type**: web application (`api/`, `web/`)

**Performance Goals**: technical recommendation, not an approved requirement: dashboard within 2 seconds at 200 active projects and their milestones

**Constraints**: VM-004 reads VM-002, VM-001 and VM-006 figures and never recalculates them; every dashboard number equals the records it opens (SC-001)

**Scale/Scope**: hundreds of projects; one dashboard for all roles apart from money visibility

## Constitution Check

*Gate before Phase 0 and after Phase 1: both pass.*

| Principle | Result |
|---|---|
| I Spec before code | Pass. Approved spec, no open questions |
| II Fixed stack | Pass. No new dependency |
| III Data rules | Pass. No schema change; links and assignments kept, never deleted |
| IV Security | Pass. Money withheld on the server under VM-006 rules |
| V Tests and done | Pass. Spec test scenarios mapped; superseded tests replaced and named |
| VI Simplicity | Pass. Figures derived on read |
| VII Visual reference | Pass. Changed dashboard screens are built here to VM-005's rules and match screenshot 122724 exactly (FR-033; SET-17, SET-26) |
| VIII Preserve | Pass. Links, sections and blueprint behaviour kept; superseded item behaviour replaced as approved |

## Project Structure

### Documentation

```text
specs/004-dashboard-vendor-project-visibility/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/http-api.md
└── tasks.md           # task list (/speckit-tasks, 2026-12-01)
```

### Source Code

```text
api/src/lib/assignment-status.ts       # rewritten on milestones (FR-011)
api/src/lib/project-health.ts          # unchanged rule (FR-017)
api/src/lib/deadline-groups.ts         # milestone target dates (FR-019)
api/src/lib/dashboard-summary.ts       # counts and tiles (FR-023 to FR-026)
api/src/modules/dashboard/routes.ts
api/src/modules/projects/figures.ts    # overview and directory figures (FR-018, FR-031)
api/src/modules/links/routes.ts        # link removal verified; milestone clearing added by VM-002 (T021)
web/src/pages/dashboard.tsx, project-detail.tsx, vendor-detail.tsx
```

**Structure Decision**: change the existing modules and library files in place.

## Phases of work

1. **Before VM-002**: verify links, past links, sections, blueprint, money tiles and counts against existing tests (FR-001 to FR-015, FR-023 to FR-025, FR-027 to FR-029).
2. **After VM-002's schema and rules**: assignment status, progress, overview, directory figures, dashboard groups, filters, sorting, attention list, recent delays and issues; link-removal clearing; remove Missing update.
3. **After VM-002's legacy migration**: verify the milestone views on migrated data (spec Dependencies).

**Merge timing (SET-23)**: the preparatory link and section verification in phase 1 may happen earlier, on the VM-004 branch. The VM-004 pull request MUST merge immediately after VM-002, with no pilot deployment between them.

Changed dashboard and overview screens are built in this pull request to VM-005's rules (VM-005-FR-029, FR-038; SET-17).

## Screenshot match (SET-26)

**Rule (SET-26, 2026-12-02)**: every screen MUST look like the uploaded POC screenshots in `docs/images/`: an exact match at the screenshot's width (1150 pixels), no dead space and the screenshots' density (VM-005-FR-005, FR-041). Only unapproved features are left out (the layout closes up), real data differs, and formats another approved specification requires are kept; any other difference needs the Product Owner's written approval before it is built. A screen without a screenshot is approved as a mock-up before it is built (VM-005-FR-042). A screen is complete only when its side-by-side comparison is signed off (VM-005-FR-043).

**This module's screens**: the dashboard matches `122724` (one row of figure tiles, the projects table, panels sized to content; the milestone groups and "no overdue milestones" message sit in the panels row); the project overview header matches `123028`; vendor detail has no screenshot and follows its approved mock-up (FR-033).

## Dependencies

VM-002 (milestones, tasks, progress, overdue, responsibility, delays), VM-001 (projects, completion date, history), VM-006 (money figures and visibility), VM-003 (advance list behind the tiles), VM-005 (presentation).

## Migration strategy

None. No schema change.

## Testing strategy

Every assignment-status case, each deadline group at IST midnight, undated milestones, multi-vendor filters, progress with standalone and no tasks, money tiles with each receipt state, link removal on active and archived projects, blueprint on new and older projects, and the absence of task dates and missing-update anywhere (spec Test scenarios).

## Regression requirements

Existing link, section and money-tile tests pass. Item-deadline, Missing update, item-progress and item-based assignment-status tests are replaced by tests of the superseding requirements, named beside each change (SC-005).

## Complexity Tracking

None.
