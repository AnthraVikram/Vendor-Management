---
description: "Task list for VM-001 Core Authentication & Directory"
---

# Tasks: VM-001 Core Authentication & Directory

**Input**: `specs/001-core-authentication-directory/` — [spec.md](spec.md) (approved v1.0), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/http-api.md](contracts/http-api.md), [quickstart.md](quickstart.md). Governing: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20.

**Tests**: required. Constitution V: every acceptance scenario has an automated test, and business-rule tests are written first. Tests run only on the guarded test database (`api/tests/test-db-guard.ts`).

**Organization**: by user story (spec §5, US-01 to US-09). Roadmap stage 3; first on the critical path.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: user story from spec §5 (US1 = US-01, and so on)

---

## Phase 1: Setup

- [X] T001 Complete `specs/001-core-authentication-directory/verification.md` (it already holds the approved implementation notes) by mapping every acceptance scenario (spec §5) and every item in spec §11 to an existing or planned test file; mark gaps
- [X] T002 [P] Add OTP delivery settings to `api/src/config.ts` and `.env.example`: delivery mode `test` (default; records messages, sends nothing) or `provider`, plus optional email and SMS provider URL and key. Provider choice stays open (DEC-32); no provider SDK (research R-01). When `NODE_ENV=production`, or when `WEB_ORIGIN` (parsed with `new URL()`) has a hostname other than exactly `localhost`, `127.0.0.1` or `::1`, the API refuses to start unless `OTP_DELIVERY_MODE=provider` and the email and SMS provider URL and key are all set; there is no fallback to `test`, and the error names the missing settings without their values (approved 2026-12-02, verification.md note P1; tests in `api/tests/unit/config.test.ts`)

---

## Phase 2: Foundational (blocks every story)

- [X] T003 Write the additive Prisma migration in `api/prisma/schema.prisma` and `api/prisma/migrations/`: StaffUser `email` "becomes optional; stays unique, lower case"; new `email_verified_at`, `phone_normalized` ("partial unique index where verified"), `phone_verified_at`, `picture_storage_key`, `picture_media_type`, `must_change_password` (default false), `contact_review_required` (default false); new tables StaffInvitation and OtpChallenge exactly as [data-model.md](data-model.md); HistoryEntry `staff_user_id`, nullable `created_by` and `updated_by`, `system_actor` enum `ICON_EMERGENCY_RECOVERY`, new actions including `EMERGENCY_PASSWORD_RESET` and `EMERGENCY_CONTACT_CORRECTION`; check constraints "either `system_actor` is null and both `created_by` and `updated_by` are set, or `system_actor` is set and both are null" and system actor only on the two emergency actions (DEC-27, SET-20); replace the existing `history_entries_target_ck` check (exactly one target, last set in `20261118120000_client_financial_management`) with one that also includes `staff_user_id`, keeping exactly one target per entry, and update the constraint assertion in `api/tests/api/client-finance-migration-rehearsal.test.ts` to match (analysis U1). This migration holds every schema change, including the new `HistoryAction` and enum values; it contains no data transformation (analysis X2). No column dropped
- [X] T004 Write the transition data migration (SET-14, spec §15.1) as its own migration folder, applied after T003's schema migration, so new enum values are never added and used in the same transaction (analysis X2); it uses no new `HistoryAction` value and writes no history; it runs once, through Prisma's migration runner (`prisma migrate deploy`), like every other migration; T005 runs the same SQL only against freshly inserted pre-transition rows after `resetDatabase()`: existing emails kept with `email_verified_at` null; phones normalised into `phone_normalized`, unverified; `contact_review_required` set for malformed emails and shared normalised phones; roles, passwords, sessions, revoked state and history unchanged (`api/prisma/migrations/`)
- [X] T005 [P] Write `api/tests/api/staff-transition-migration.test.ts` so it runs in CI on the guarded test database (analysis K1), not only on the embedded cluster: after `resetDatabase()`, insert staff rows in their pre-transition state, run the T004 migration's SQL against them, and assert every SET-14 rule, no account deleted, merged or recreated, and history untouched. No `skipIf` on the database host; the existing test-database guard is unchanged
- [X] T006 [P] Write unit tests first, then implement `api/src/lib/otp.ts`: 6-digit codes from `crypto.randomInt`, stored only as HMAC; expiry 5 minutes; blocked at 3 wrong attempts; at most 4 sends (initial plus 3 resends); 2-minute cooldown; single use; newer code invalidates older (FR-004 to FR-008, FR-020; tests in `api/tests/unit/otp.test.ts`)
- [X] T007 [P] Write tests first, then implement `api/src/lib/delivery.ts`: one `deliver({ channel, to, purpose, code })` port with a recording test transport and provider transports over built-in `fetch`; no OTP in logs (research R-01; `api/tests/unit/delivery.test.ts`)
- [X] T008 [P] Write tests first, then implement `api/src/lib/throttle.ts`: sign-in 10 per identifier and address and 50 per address in 15 minutes, reset on success; recovery and invitation-code requests per identifier and per address with the same thresholds as technical default; code verification and resend also per address (FR-014, FR-070; research R-03; `api/tests/unit/throttle.test.ts`)
- [X] T009 [P] Write tests first, then implement `api/src/middleware/security-headers.ts` and register it in `api/src/app.ts`: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, a CSP limited to the application origin, HSTS when not on localhost (FR-069; `api/tests/api/security-headers.test.ts`)
- [X] T010 Extend `api/src/lib/history.ts` with the staff target and the system actor, allowing the system actor only for `EMERGENCY_PASSWORD_RESET` and `EMERGENCY_CONTACT_CORRECTION`; details never hold a password, OTP or identity document (FR-064, FR-068, DEC-27, SET-20; tests in `api/tests/api/history.test.ts`)
- [X] T011 Add a separate `staffPhoneKey` to `api/src/lib/phone.ts` (digits with country code, FR-031) with unit tests. `phoneKey` and `phoneMatches` stay unchanged, so vendor and import duplicate matching (VM-003-FR-011) is unaffected, and the existing `phone.test.ts` cases still pass

**Checkpoint**: schema, OTP, delivery, throttle, headers and history ready.

---

## Phase 3: US-01 Join through an invitation (P1)

**Goal**: Administrators invite by email or mobile; invitees verify a code and set a password. **Independent test**: invite, verify, set password, sign in.

- [X] T012 [P] [US1] Write `api/tests/api/invitations.test.ts` first: email and mobile invitations, 7-day expiry, code expiry, 3 wrong attempts, cooldown, fourth resend refused, fresh invitation invalidates the old, single use, generic responses; revoking a pending invitation invalidates its code and only pending invitations can be revoked (SET-22); direct `POST /staff` refused (US-05 scenario 12, SET-21); acceptance identifies the invitation by the contact value and code the invitee enters, with responses that do not reveal whether the contact belongs to an account (analysis U2); an Administrator invitation to an email or phone already held by any existing staff account, verified, unverified or revoked, is refused with a clear explanation, no contact is moved and no account is created (analysis U3, PO-8) (spec §11; FR-001 to FR-010)
- [X] T013 [US1] Implement `POST /staff/invitations` and `POST /staff/invitations/:id/replace` in `api/src/modules/staff/routes.ts` (Administrator only; one pending invitation per contact value; role required; refuse a contact already held by any existing staff account, verified, unverified or revoked, with a clear explanation to the Administrator, never transferring the contact or creating a duplicate account; analysis U3, PO-8) and `POST /staff/invitations/:id/revoke` (SET-22); remove the direct-creation route `POST /staff` from `api/src/modules/staff/routes.ts` and replace the assertions in `api/tests/api/auth.test.ts` that create staff through it (user story 1 scenarios 1 to 7, the signed-out create check and the duplicate-email test), naming each in the pull request (SET-21, SC-011)
- [X] T014 [US1] Implement `POST /auth/invitations/verify`, `/resend` and `/complete` in `api/src/modules/auth/routes.ts` using `otp.ts`, `delivery.ts` and `throttle.ts`; the invitation email or SMS carries a link to the acceptance page, where the invitee enters their contact value and the code; the invitation is found by that contact value and its live code, with no invitation-token column, and every public response stays generic (FR-010; analysis U2); activation creates the verified contact and records `ACTIVATED` history
- [X] T015 [P] [US1] Replace the create-account form (name, email, role, password) in `web/src/pages/staff.tsx` with the invitation form, including a confirmed "Revoke invitation" control for pending invitations (SET-21, SET-22, VM-005-FR-020), and add an invitation-acceptance page in `web/src/pages/` (code entry, resend with wait time, password setup); tests in `web/tests/`

## Phase 4: US-02 Sign in and manage sessions (P1)

**Goal**: sign in with a verified email or mobile and password; existing staff move to verified contacts. **Independent test**: sign in by email and by mobile; transition gate.

- [X] T016 [P] [US2] Write `api/tests/api/auth.test.ts` additions first: sign-in by verified email and by verified mobile, same refusal for unknown, wrong and revoked, no material timing difference (threshold and method in research R-03), throttle window and reset, sessions up to 7 days, sign-out, errors that reveal no account existence or internals (FR-011 to FR-017, FR-071)
- [X] T017 [US2] Change `POST /auth/login` in `api/src/modules/auth/routes.ts`: either identifier, throttle, fixed-hash comparison for unknown identifiers, transition sign-in by existing unverified email only to reach verification (spec §15.1, AUD-15.2)
- [X] T018 [US2] Add the verification and forced-change gates to `api/src/middleware/session.ts`: with no verified contact only verification, sign-out and `GET /auth/me` work, including sessions opened before the upgrade; with the forced-change mark only password change, sign-out and `GET /auth/me` work (research R-07, FR-072); update `createUser` in `api/tests/helpers.ts` to create staff with a verified email by default, with an option for an unverified transition account, so every existing module's tests pass the new gate
- [X] T019 [P] [US2] Write `api/tests/api/staff-transition.test.ts` first: existing account signs in, must verify before any other page, explanation shown, no forced password reset, revoked accounts get no verification request; the code is sent to the existing email through `POST /auth/contacts` (SET-14 items 1 to 7)
- [X] T020 [P] [US2] Update `web/src/pages/sign-in.tsx` for email or mobile and add the verification-required screen with its explanation (AUD-15.7); keep Switch user as approved, with the sign-in screen identifying who signed out (FR-023; US-02 scenario 5); tests in `web/tests/sign-in.test.tsx`

## Phase 5: US-03 Change or recover password (P1)

**Goal**: own change, recovery by code, Administrator reset, forced change after emergency reset. **Independent test**: each path ends the right sessions.

- [X] T021 [P] [US3] Write `api/tests/api/password.test.ts` first: own change needs current password and ends other sessions; recovery codes follow invitation rules and end all sessions; Administrator reset ends all sessions and cannot bypass own current password; forced-change mark clears only on successful change (FR-018 to FR-022, FR-072)
- [X] T022 [US3] Implement `POST /auth/recovery`, `/recovery/verify`, `/recovery/resend`, `/recovery/complete` and change `POST /auth/password` and the password reset in the existing `PATCH /staff/:id` (another staff member only; setting one's own password there is refused, FR-022) in the auth and staff route files
- [X] T023 [P] [US3] Add forgot-password and forced-change screens under `web/src/pages/`; tests in `web/tests/`

## Phase 6: US-04 Maintain my staff profile (P1)

**Goal**: name, verified contacts, picture. **Independent test**: change a contact; last verified contact kept; picture upload.

- [X] T024 [P] [US4] Write `api/tests/api/profile.test.ts` first: at least one verified contact, new contact active only after its code, last verified contact cannot be removed, duplicate staff contacts refused, identity, role and attribution unchanged by edits, picture type and size checks, replacing and removing one's own picture, default avatar when none (FR-025 to FR-034; US-04 scenarios 2 to 4)
- [X] T025 [US4] Implement `PATCH /auth/profile`, `POST /auth/contacts`, `/contacts/verify`, `/contacts/resend` in `api/src/modules/auth/routes.ts`; `POST /auth/contacts` with the stored unverified email or phone sends the transition code to that contact (AUD-15.3)
- [X] T026 [US4] Implement `PUT /auth/picture` and `GET /auth/picture/:staffId` (JPEG or PNG, at most 2 MB, content-checked, stored in `FILE_STORAGE_DIR`, authenticated read; read scope is a technical recommendation) and `DELETE /auth/picture` to remove one's own picture, after which the default avatar shows (US-04 scenario 4), reusing `api/src/lib/document-content.ts`
- [X] T027 [P] [US4] Add the profile page and contact verification steps in `web/src/pages/`; picture or default avatar in `web/src/ui/profile-menu.tsx`; tests in `web/tests/profile-menu.test.tsx`

## Phase 7: US-05 Manage staff access (P1)

**Goal**: Administrator-only staff management, contact correction, transition list and emergency recovery support. **Independent test**: every staff action refused for non-Administrators, including direct API calls.

- [X] T028 [P] [US5] Write `api/tests/api/staff.test.ts` additions first: statuses pending, accepted/active, expired, replaced and revoked (FR-036); revoke ends sessions and keeps attribution; restore needs a new sign-in; last Administrator protected under concurrency; nobody changes own role; an Administrator cannot change another staff member's name and `PATCH /staff/:id` refuses `name`, while `PATCH /auth/profile` still changes one's own name (SET-24); non-Administrators refused (FR-024, FR-034, FR-035 to FR-040, SC-001)
- [X] T029 [US5] Extend `GET /staff` in `api/src/modules/staff/routes.ts` with statuses and the list of active accounts awaiting verification or needing contact correction (AUD-15.7)
- [X] T030 [US5] Implement `POST /staff/:id/contacts` for Administrator contact correction: saved unverified, active only after that person's code, no way to mark verified, history records who and when (DEC-24(b), FR-034 exception); remove the `phone` and `name` fields from `PATCH /staff/:id` so no Administrator route changes a contact without OTP verification or changes another person's name (DEC-24(b), SET-24)
- [X] T031 [US5] Record every staff event in shared history: invitation, replacement, invitation revocation, activation, role change, revoke, restore, password reset, contact changes (FR-041; DEC-20) in `api/src/modules/staff/routes.ts` and `api/src/modules/auth/routes.ts`
- [X] T032 [US5] Write tests first, then implement the operator script `api/scripts/emergency-reset.ts`: (a) emergency contact correction, saved unverified, history action "Emergency contact correction" under the system actor with affected account, authorising custodian, reason and time (SET-20); (b) emergency password reset with temporary password, forced-change mark, all sessions ended, history action "Emergency password reset" under the system actor (DEC-25.4, DEC-27, FR-072). Prints only the temporary password; creates no staff account or sign-in identity (`api/tests/api/emergency-reset.test.ts`)
- [X] T033 [P] [US5] Update `web/src/pages/staff.tsx` with status pills per VM-005-FR-003, the transition list and contact correction; tests in `web/tests/staff.test.tsx`

## Phase 8: US-06 Maintain one searchable vendor directory (P1)

- [X] T034 [P] [US6] Map FR-042 to FR-052 to existing tests in `api/tests/api/vendors.test.ts` and `web/tests/vendor*.test.tsx`; add missing tests (duplicate GSTIN refused, duplicate phone confirmed, rating history kept) and record in `verification.md`

## Phase 9: US-07 Maintain one project directory with reliable completion dates (P1)

- [X] T035 [P] [US7] Write `api/tests/api/projects.test.ts` additions first: completion date for completed, reopened, recompleted, created-as-Completed and pre-history projects; editing other fields, archiving or restoring never changes the completion date, and it cannot be entered by hand (US-07 scenarios 6 and 8); replace the superseded "created as Completed has no completion date" assertion and name it in the pull request (FR-055, SC-009)
- [X] T036 [US7] Implement the completion date derivation in `api/src/modules/projects/routes.ts` and `api/src/modules/projects/figures.ts`, recording the creation event for projects created as Completed (research R-09a)
- [X] T037 [P] [US7] Verify FR-053, FR-054 and FR-057 to FR-060 against existing tests; confirm the directory shows the FR-056 fields (the figures themselves are verified in VM-004, VM-004-FR-031) (`api/tests/api/projects.test.ts`, `api/tests/api/lists.test.ts`)
- [X] T038 [US7] Measure the directory first page with 1,000 vendors and 200 projects in `api/tests/api/performance.test.ts`; move paging into the database only if over 2 seconds (FR-059, SET-10)

## Phase 10: US-08 Find records quickly (P2)

- [X] T039 [P] [US8] Verify FR-061 to FR-063 against `api/tests/api/search.test.ts`; add missing literal-character and archived-marker cases

## Phase 11: US-09 Trace who changed what (P2)

- [X] T040 [P] [US9] Verify FR-064 to FR-068 against `api/tests/api/history.test.ts`; add tests that history is read-only, excludes secrets and shows staff-target and system-actor entries only as approved

---

## Phase 12: Polish & cross-cutting

- [X] T041 Update `specs/001-core-authentication-directory/verification.md` with every scenario mapped to a passing test
- [X] T042 [P] Document the operator script's use and its link to the Emergency Account Recovery Register (outside the application) for the operations guide (DEC-25, DEC-26) in `specs/001-core-authentication-directory/quickstart.md` and the operations guide draft
- [X] T043 Run `npm run lint`, `npm run typecheck`, `npm test` and the quickstart scenarios; name every superseded assertion in the pull request (SC-011) (results in `specs/001-core-authentication-directory/verification.md`)
- [X] T044 Run `graphify update .` after code changes (CLAUDE.md) and `converge` before opening the pull request (constitution V)
- [X] T045 Update the fictional sample staff in `api/prisma/seed.ts` so seeded accounts have a verified email and pass the verification gate in development and the pilot, keeping the seed safe to run again and changing no other sample record; update `api/tests/api/seed.test.ts` (VM-PILOT-FR-002; seed still runs only through `npm run seed`)

---

## Dependencies & execution order

- Phase 1 → Phase 2 → stories. US-01 to US-05 depend on Phase 2; US-02's gate (T018) is needed before US-03's forced change. US-06 to US-09 depend only on Phase 1 and can run in parallel with US-01 to US-05.
- **Cross-module**: VM-001 is first. It provides identity, roles, sessions, the completion date (needed by VM-003) and the shared history (used by VM-002 for edit history). VM-005 restyles VM-001's screens afterwards (SET-17).
- **Before pilot deployment (not tasks here)**: DEC-32 providers, DEC-25 and DEC-26 operations guide, DEC-15.

## Parallel example

T005 to T009 and T011 run in parallel once T003 exists; T034, T037, T039 and T040 run in parallel with the auth stories.

## Implementation strategy

MVP: Phases 1 and 2, then US-01 and US-02 (invitation, sign-in, transition gate). Then US-03 to US-05, then the directory and history verification stories. One branch and one pull request (constitution I).

---

## Phase 13: Convergence

- [X] T046 Decide with the Product Owner who may read staff-account history (VM-001-FR-067 says every active role reads history; staff management is Administrator-only, FR-039), then expose staff-target and ICON Emergency Recovery entries through `GET /history` with that read scope and show them where staff are managed per FR-041, FR-067 (partial)
- [X] T047 Review and confirm the literal-search change applied to the vendor and project directory searches as well as global search (`literalText()` in `api/src/modules/vendors/routes.ts` and `api/src/modules/projects/routes.ts`) per FR-063, FR-044, FR-056 (unrequested)
- [X] T048 Add a dedicated invitation history target: nullable `staff_invitation_id` on `history_entries`, included in `history_entries_target_ck`, in a new additive migration; record invitation issuance, replacement and revocation against the invitation, not an Administrator's account; readable by Administrators only (approved 2026-12-02; amends data-model.md HistoryEntry; FR-041)
- [X] T049 Add a development-only way to read the one-time codes recorded by the `test` delivery mode: available only when the mode is `test` (never in production or when hosted, note P1) and only to requests from the local machine; codes are never logged (approved 2026-12-02; research R-01)
- [X] T050 Record in `verification.md` the approved confirmations of 2026-12-02: recovery does not clear the forced-change mark (FR-072), the invitee chooses their own name at acceptance (FR-025, SET-24), the completion token lasts 15 minutes after a correct code (U2), and emergency actions leave `updated_by` on the account and its sessions unchanged with history under ICON Emergency Recovery (DEC-27, SET-20)

## Phase 14: Screenshot match (SET-26, 2026-12-02)

**Purpose**: VM-001 is built; its screens are brought to the screenshots in the VM-005 pull request (FR-073).

- [ ] T051 Product Owner sign-off of side-by-side images for sign-in, forgot-password and invitation acceptance (`122618`) and staff and invitations (`122654`), and of the approved profile mock-up, delivered by VM-005 T029, T033, T034 and T036; record in `verification.md` (FR-073)
