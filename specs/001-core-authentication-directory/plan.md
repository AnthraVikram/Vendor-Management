# Implementation Plan: VM-001 Core Authentication & Directory

**Branch**: one implementation branch for VM-001, created when implementation starts (constitution I; how the baseline documents are committed is DEC-18) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: approved specification `specs/001-core-authentication-directory/spec.md` (version 1.0), PRD v1.2 and Constitution v2.2.0 when first written (2026-11-30); current governing versions: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20

**Status**: Pilot implementation plan. Roadmap stage 3, first on the critical path.

## Summary

Keep the vendor and project directories, search and history working as built, and replace password-only staff access with the approved model: Administrator invitations with a one-time code (OTP) sent by email or SMS, sign-in with a verified email or mobile and password, OTP contact verification and password recovery, profiles with a picture, Administrator contact correction, the existing-staff transition (SET-14), emergency recovery support (DEC-24 to DEC-27) and the forced password change (FR-072). Close the known gaps: sign-in throttling, timing, session invalidation, security headers and the completion date. All schema changes are additive and keep every existing record.

## Technical Context

**Language/Version**: TypeScript, Node 24 or later

**Primary Dependencies**: Express 4, Prisma 6, Zod 3, bcrypt, multer, React 19, Vite 7. No new runtime dependency: OTP email and SMS go through provider HTTP APIs with Node's built-in `fetch` ([research.md](research.md) R-01)

**Storage**: PostgreSQL 17; profile pictures in `FILE_STORAGE_DIR`

**Testing**: Vitest, Supertest, Testing Library (guarded test database only)

**Target Platform**: current Chrome, Edge, Safari and Firefox (ASM-05); one Linux server process (ASM-03)

**Project Type**: web application (`api/`, `web/`)

**Performance Goals**: directory first page within 2 seconds at 1,000 vendors and 200 projects (FR-059, SC-010)

**Constraints**: preserve existing data and behaviour (spec §15); no destructive database operation; server-side checks on every route; no secret, OTP or password in any response, log or history entry

**Scale/Scope**: one firm, tens of staff, about 1,000 vendors and hundreds of projects

## Constitution Check

*Gate before Phase 0 and after Phase 1: both pass.*

| Principle | Result |
|---|---|
| I Spec before code | Pass. Approved spec with no open questions; one implementation branch and pull request |
| II Fixed stack | Pass. No new runtime dependency; providers reached with built-in `fetch` |
| III Data rules | Pass. Additive Prisma migrations; audit columns on every new table; the one approved attribution exception (history actor "ICON Emergency Recovery" for emergency password resets and emergency contact corrections, DEC-27 and SET-20) is implemented exactly as scoped, matching constitution Principle III (version 2.2.1) and PRD FR-14 (version 1.3) |
| IV Security | Pass. bcrypt for passwords; OTPs stored only as hashes; server-side checks and validation; profile pictures served only through an authenticated route |
| V Tests and done | Pass. Every acceptance scenario and the spec §11 list map to Vitest and Supertest tests |
| VI Simplicity | Pass. In-memory throttle for one process (ASM-03); nothing built for deferred modules |
| VII Visual reference | Applied through VM-005 (sign-in, invitation and staff screens), matched exactly to the screenshots (FR-073; SET-26) |
| VIII Preserve | Pass. Existing accounts, passwords, roles, sessions rules and directories kept; the transition follows SET-14 |

## Project Structure

### Documentation (this module)

```text
specs/001-core-authentication-directory/
├── spec.md
├── plan.md            # this file
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/http-api.md
└── tasks.md           # task list (/speckit-tasks, 2026-12-01)
```

### Source Code (repository root)

```text
api/prisma/schema.prisma, api/prisma/migrations/       # additive migrations
api/src/modules/auth/routes.ts                         # sign-in, invitations, OTP, recovery, contacts
api/src/modules/staff/routes.ts                        # staff administration, contact correction, transition list
api/src/middleware/session.ts                          # verification and forced-change gates
api/src/middleware/security-headers.ts                 # new, FR-069
api/src/lib/otp.ts, api/src/lib/delivery.ts            # new: OTP rules; email and SMS delivery port
api/src/lib/throttle.ts                                # new, FR-014 and FR-070
api/src/lib/history.ts                                 # staff target and system actor (DEC-27, SET-20)
api/src/modules/projects/routes.ts                     # completion date (FR-055)
api/scripts/emergency-reset.ts                         # new operator script (DEC-25.4)
web/src/pages/sign-in.tsx, staff.tsx, profile pages    # screens built here; restyled by the VM-005 pull request (SET-17)
api/tests/api, api/tests/unit, web/tests
```

**Structure Decision**: keep the existing `api/` and `web/` layout and module folders; new code goes into the existing auth, staff and lib areas.

## Phases of work

1. **Foundations**: security headers, throttle, timing-safe sign-in, session invalidation on own password change, completion date. No schema change.
2. **Schema**: additive migrations for verified contacts, invitations, OTP challenges, profile pictures, the forced-change mark, review flags, the history staff target and system actor ([data-model.md](data-model.md)).
3. **Invitations and OTP**: invitation, verification, password setup, resend, fresh invitation, recovery, contact verification, all through the delivery port.
4. **Profiles and Administrator tools**: profile and picture, contact correction (DEC-24(b)), staff status list and transition list (AUD-15.7).
5. **Existing-staff transition** (SET-14, §15.1): data migration, sign-in gate to verification, and the gate on sessions opened before the upgrade.
6. **Emergency recovery support**: operator script for contact correction and password reset (DEC-24(a), DEC-25.4), forced change (FR-072), history with the system actor for both events (DEC-27, SET-20).
7. **Directories and history**: verify FR-042 to FR-068 against existing tests; measure FR-059. The directory figures in FR-056 (vendor count, progress, health, overdue count, earliest open deadline) are supplied by VM-004-FR-031 from VM-002 data; they are verified in VM-004's pull request, and this module checks only that the directory shows them.

## Screenshot match (SET-26)

**Rule (SET-26, 2026-12-02)**: every screen MUST look like the uploaded POC screenshots in `docs/images/`: an exact match at the screenshot's width (1150 pixels), no dead space and the screenshots' density (VM-005-FR-005, FR-041). Only unapproved features are left out (the layout closes up), real data differs, and formats another approved specification requires are kept; any other difference needs the Product Owner's written approval before it is built. A screen without a screenshot is approved as a mock-up before it is built (VM-005-FR-042). A screen is complete only when its side-by-side comparison is signed off (VM-005-FR-043).

**This module's screens**: sign-in, forgot-password and invitation acceptance match `122618`; staff and invitations match `122654`; the profile page has no screenshot and follows its approved mock-up. VM-001 is built; these screens are brought to the screenshots in the VM-005 pull request (VM-005 T029, T033, T034) and signed off there (FR-073).

## Dependencies

- **Provides** identity, roles, sessions, vendors, projects, the completion date and the shared history to VM-002 to VM-006.
- **VM-005** presents the new screens; account statuses follow VM-005-FR-003.
- **Before pilot deployment** (not before implementation): OTP email and SMS providers, including Indian SMS sender and template registration ([research.md](research.md) R-01; DEC-32); the operations guide items in DEC-25 and DEC-26; DEC-15.

## Migration strategy

Additive migrations only. Existing staff keep their ID, role, password and relationships; every existing email starts unverified; shared or unusable contacts are flagged for review; revoked accounts stay revoked (SET-14). No account is deleted, merged, recreated or re-invited. Rehearse on a copy of development data before any shared environment.

## Testing strategy

Spec §11 list plus every acceptance scenario, on the guarded test database. OTP delivery is tested through a test transport that records messages; no real provider is called in tests. See [testing-strategy.md](../testing-strategy.md) and [quickstart.md](quickstart.md).

## Regression requirements

All existing auth, staff, vendor, project, search and history tests pass, except assertions superseded by approved requirements (for example sign-in by email only), which are replaced and named in the pull request.

## Complexity Tracking

None. No constitution violation needs justification.
