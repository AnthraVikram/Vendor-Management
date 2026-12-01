# Verification: VM-001 Core Authentication & Directory

**Status**: started 2026-12-01 with the approved implementation notes below. The scenario-to-test mapping is added by task T001 and completed by T041; results are recorded by T043.

## Approved implementation notes

Approved by the Product Owner on 2026-12-01 as resolutions of the VM-001 pre-implementation analysis. They settle technical details within the approved specification, plan and tasks; they add no product scope. Resolutions U1, U2, X2 and K1 are written into [tasks.md](tasks.md) (T003, T004, T005, T012 to T014).

| ID | Note | Applies to |
|---|---|---|
| U3, PO-8 | An Administrator invitation is refused when the proposed email or phone number is already held by any existing staff account, whether verified, unverified or revoked. The Administrator sees a clear explanation. The existing contact is never transferred or reassigned, and no duplicate account is created. Public invitation, code and recovery responses stay generic under VM-001-FR-010. Also written into T012 and T013. | FR-001, FR-010, FR-031; §15.1 AUD-15.2, AUD-15.5 |
| U4 | VM-001 delivers the security headers on API responses (T009). The same protections for the web page itself (content security policy, framing, referrer, HTTPS) depend on how the built web application is served, and are a pilot-hosting requirement (VM-PILOT-FR-005, FR-007). The pull request states this split. | FR-069 |
| U5 | `POST /auth/login` keeps its existing `email` field for compatibility. The field accepts either a verified email address or a verified mobile number as the identifier. The web sign-in page and the test `signIn` helper keep sending `email`. | FR-011, FR-013 |
| U6 | Staff phone numbers are normalised with `+91` as the country code for 10-digit Indian numbers. Where a legacy contact cannot be normalised with certainty, or is ambiguous or shared, it is flagged for Administrator review (`contact_review_required`) rather than guessed. | FR-031, T004, T011; §15.1 AUD-15.5 |
| U7 | A Completed project's completion date comes from reliable existing history: the latest change of status into Completed; otherwise, when the project has a creation history entry and no status change since, its creation date; otherwise the project shows Completed without a date. The superseded assertions in `api/tests/api/projects.test.ts` are named in the pull request. | FR-055, T035, T036 |
| G1 | The local checks in T043 also run the web build (`npm run build -w web`). Adding a build step to CI belongs to VM-005 and the pilot environment work. | Spec §16, T043 |
| G2 | The directory first page is measured with 1,000 vendors and 200 projects and the result recorded here. The test's limit is set so it does not fail on slower CI hardware; paging moves into the database only if the measured time exceeds 2 seconds (SET-10). | FR-059, SC-010, T038 |
| G3 | API-level tests confirm the throttle refusal for repeated password-recovery requests (T021) and invitation-code requests (T012), in addition to the unit tests in T008. | FR-070, T008, T012, T021 |
| P1 | Approved 2026-12-02. One-time codes must really be sent outside local development. When `NODE_ENV=production`, or when `WEB_ORIGIN` parsed with `new URL()` has any hostname other than exactly `localhost`, `127.0.0.1` or `::1`, the API refuses to start unless `OTP_DELIVERY_MODE=provider` and all four provider settings (email URL and key, SMS URL and key) are set. An unset mode counts as `test` and is refused; there is no fallback to `test`. The error names the missing or invalid settings and never their values. `test` stays the default for local development and automated tests. No provider is chosen and no SDK is added (DEC-32 stays open). | FR-002, FR-017; VM-PILOT-FR-005; T002 |
| X1 | Every history reader handles entries without a staff author: `api/src/modules/client-finance/routes.ts`, `api/src/modules/dashboard/routes.ts`, `api/src/modules/history/routes.ts`, `api/src/modules/schedules/routes.ts` and the web history panel. For the two permitted system-actor events (emergency password reset and emergency contact correction) the author is shown as "ICON Emergency Recovery". | FR-064, FR-067; DEC-27, SET-20; T010, T040 |

## Scenario-to-test mapping

Completed by T041 on 2026-12-02. Every acceptance scenario and spec §11 item now has a passing automated test on the guarded test database. Files are under `api/tests/` and `web/tests/`.

### Acceptance scenarios (spec §5)

| Scenario | Passing tests |
|---|---|
| US-01 1–2 invite by email, by mobile; code by the right channel | `api/api/invitations.test.ts` (invites by email…; invites by mobile…) |
| US-01 3, 10 code within 5 minutes; name and password; sign-in | `invitations.test.ts` (accepts the code…; activates a mobile invitation…); `web/vm001-account-pages.test.tsx` (accepting an invitation) |
| US-01 4 expired invitation, directed to an Administrator | `invitations.test.ts` (refuses an invitation older than 7 days…) |
| US-01 5, 6 code expiry; blocked on the third wrong attempt | `invitations.test.ts`; `api/unit/otp.test.ts` |
| US-01 7, 8, 9 cooldown with wait; fourth resend refused; Administrator issues a fresh invitation | `invitations.test.ts`; `otp.test.ts`; `web/vm001-account-pages.test.tsx` (wait shown) |
| US-01 11 code and completion single use | `invitations.test.ts` (uses a code and a completion once only) |
| US-02 1 verified email or mobile and password | `api/api/sign-in.test.ts` (signs in by verified email or verified mobile…; refuses an unverified email or mobile…) |
| US-02 2 one refusal for unknown, wrong, revoked | `sign-in.test.ts`; `api/unit/sign-in-message.test.ts` |
| US-02 3 rate limit without revealing the account | `sign-in.test.ts` (refuses the 11th attempt…); `api/unit/throttle.test.ts` |
| US-02 4 own password change: this session stays, others end | `api/api/auth.test.ts` (keeps this session and ends every other one…); `api/api/password.test.ts` |
| US-02 5 Switch user | `web/profile-menu.test.tsx` (switching user) |
| US-02 6, 7 7-day expiry; signed-out session refused | `sign-in.test.ts` (ends a session after 7 days and on sign-out) |
| US-02 8 revoked account refused on next request | `api/api/staff.test.ts` (revokes an account…); `auth.test.ts` |
| US-03 1 own change needs current password | `password.test.ts` (needs the current password…) |
| US-03 2–5 recovery by verified contact, same code rules, all sessions end | `password.test.ts` (recovers by a verified email or mobile…; applies the invitation code rules…); `web/vm001-account-pages.test.tsx` (recovering a password) |
| US-03 6 Administrator resets another person's password, not their own | `password.test.ts` (lets an Administrator reset…) |
| US-03 7 recovery reveals no account | `password.test.ts` (answers every recovery request the same way…) |
| US-04 1, 10, 11 own name; identity, role and attribution kept | `api/api/profile.test.ts` (edits only my own name…); `web/vm001-account-pages.test.tsx` (my profile) |
| US-04 2–4 upload, default avatar, replace, remove picture | `profile.test.ts` (uploads, replaces and removes my picture…); `web/vm001-account-pages.test.tsx`; `web/profile-menu.test.tsx` (default avatar; picture in the menu) |
| US-04 5–8 at least one verified contact; new contacts by code | `profile.test.ts` (makes a new email active only after its code…; adds a phone…; keeps at least one verified contact…) |
| US-04 9 contact held by another account refused | `profile.test.ts` (refuses a contact held by another staff account…) |
| US-05 1, 2, 12 invitation by role; invitee sets the password; no direct creation | `invitations.test.ts`; `web/staff.test.tsx` (invites by email or mobile…) |
| US-05 3 statuses visible | `staff.test.ts` (lists accounts and invitations…); `web/staff.test.tsx` (shows each invitation status in words…; shows account marks…) |
| US-05 4–6 revoke ends sessions; attribution kept; restore brings no session | `staff.test.ts` (revokes an account…) |
| US-05 7 change another person's role | `staff.test.ts`; `web/staff.test.tsx` |
| US-05 8 reset another person's password | `password.test.ts`; `web/staff.test.tsx` |
| US-05 9 non-Administrators refused, including direct calls | `staff.test.ts` (refuses every staff-management route…); `invitations.test.ts`; `auth.test.ts` |
| US-05 10 never zero active Administrators, including concurrency | `api/api/staff-concurrency.test.ts`; `api/unit/last-admin.test.ts` |
| US-05 11 no self-registration | `invitations.test.ts` (direct creation returns 404; invitation routes are Administrator-only) |
| US-05 13 revoke a pending invitation | `invitations.test.ts` (revokes a pending invitation…); `web/staff.test.tsx` (confirmed revoke) |
| US-05 14 no name change by an Administrator | `staff.test.ts` (changes another person's role… refuses a name or phone change); `web/staff.test.tsx` |
| US-06 1–8 vendor directory | `api/api/vendors.test.ts` (including duplicate GSTIN refused with 409, duplicate phone confirmed, rating history); `api/api/lists.test.ts` (Active and Archived views, paging and totals); `web/vendors-list.test.tsx`, `web/vendor-form.test.tsx` |
| US-07 1, 7 name required; date order | `api/api/projects.test.ts` |
| US-07 2–6, 8 completion date | `projects.test.ts` (reads the completion date from history; keeps the completion date of the current Completed period…; never takes a completion date from the caller…; shows Completed without a date…) |
| US-08 1–6 global search | `api/api/search.test.ts`; `web/navigation-aids.test.tsx` |
| US-08 7 special characters literally | `search.test.ts` (search special characters; directory search special characters) |
| US-09 1–5 history | `api/api/history.test.ts` (including no write routes, no fabricated entries, staff target and system actor); `api/unit/history-diff.test.ts` |

### Required test coverage (spec §11)

Every item in spec §11 is covered by the tests above. In addition: timing consistency (`sign-in.test.ts`, takes no materially different time…; `api/unit/passwords.test.ts`); forced change after an emergency reset (`password.test.ts`; `api/api/emergency-reset.test.ts`); security headers (`api/api/security-headers.test.ts`; `api/unit/session-cookie.test.ts`); code delivery (`api/unit/delivery.test.ts`); configuration (`api/unit/config.test.ts`); staff transition (`api/api/staff-transition-migration.test.ts`, `api/api/staff-transition.test.ts`).

### Superseded assertions (SC-011), named for the pull request

| Test | Was | Now |
|---|---|---|
| `auth.test.ts` (covers user story 1 scenarios 1 through 7) | Staff created through `POST /staff` | Created as invited staff; an Office Team member's invitation attempt is refused (SET-21) |
| `auth.test.ts` (keeps other sessions open when a person changes their own password) | Other sessions stayed open | Renamed: this session stays, every other one ends (FR-018) |
| `auth.test.ts` (refuses a duplicate email, including one held by a revoked account) | Duplicate check on direct creation | Renamed: an invitation to an email another account holds is refused, CONTACT_IN_USE (SET-21, PO-8) |
| `auth.test.ts` (GET /api/auth/me adds created_at…) | Exactly five fields | Adds `contacts`, `mode`, `picture_url` and `contact_review_required`; the original fields are unchanged |
| `projects.test.ts` (reads the completion date from history) | A project created as Completed had no date | It has its creation date (FR-055) |
| `web/sign-in.test.tsx`, `web/app.test.tsx`, `web/profile-menu.test.tsx` | Field labelled Email | Email or mobile number (FR-011) |
| `web/profile-menu.test.tsx` (initials) | Icon showed initials | Default avatar or picture (FR-032) |
| `web/staff.test.tsx`, `web/loading-placeholders.test.tsx` | `GET /api/staff` returned an array | Accounts with statuses and marks, and invitations (FR-036) |

## Measurements and implementation notes

- **Directory performance (FR-059, SC-010; note G2).** 1,000 vendors and 200 projects, first page of 50, warm-up then 5 runs on the embedded test database: vendors median 54 ms (slowest 64 ms), projects median 37 ms (slowest 38 ms). Far below the 2-second decision line, so paging stays as built (SET-10). The test's own limit is 4 seconds so slower CI hardware does not fail it.
- **Timing (FR-015; research R-03).** Unknown-identifier and wrong-password medians differ by less than 50 ms; the fixed hash has the same bcrypt cost as a real password hash.
- **U1.** `history_entries_target_ck` now includes `staff_user_id` (migration `20261202120000_staff_access_verified_contacts`). The rehearsal assertion in `client-finance-migration-rehearsal.test.ts` needed no change: that test applies migrations only up to Feature 006, so the constraint it checks is still the Feature 006 version.
- **X1.** The history readers are the history route, the client-finance history and the dashboard feed; all three show the author through `historyAuthor()`. The schedules "author" named in the earlier note is a price-entry author, not history, and needed no change.
- **FR-063.** Prisma's `contains` did not escape SQL wildcards, so `%` and `_` matched anything in the global search and both directory searches. Fixed with `literalText()` in all three.

## Results (T043)

Run on 2026-12-02 on branch `vm-001-core-authentication-directory`, tests on the guarded embedded test database only.

| Check | Result |
|---|---|
| `npm run lint` | Pass |
| `npm run typecheck` (API, including `api/scripts`, and web) | Pass |
| `npm run build -w web` (note G1) | Pass |
| API tests | 92 files, 671 passed |
| Web tests | 50 files, 385 passed, 1 skipped (the existing skip in `vendor-form.test.tsx`) |
| Script tests | 1 file, 41 passed |
| Quickstart scenarios | Each is covered by the passing tests named above; the emergency script was run only by `emergency-reset.test.ts` |

## Approved confirmations and changes of 2026-12-02 (T046 to T050)

| ID | Decision | Applies to |
|---|---|---|
| T046 | Staff-account and invitation history are readable by Administrators only, through `GET /history?staff_user_id=` and `?staff_invitation_id=`, and shown on the Staff page. Office Team and Accountants are refused; their vendor, project and other history access is unchanged. | FR-041, FR-067, FR-039 |
| T047 | Literal matching of `%`, `_` and `\` applies to global search and to the vendor and project directory searches alike (`literalText()`). | FR-063, FR-044, FR-056 |
| T048 | Invitation events (invited, replaced, revoked) are recorded against the invitation itself through a new history target, `staff_invitation_id` (migration `20261202120200_history_invitation_target`), attributed to the acting Administrator and never added to that Administrator's own account history. Amends data-model.md HistoryEntry. | FR-041; DEC-20 |
| T049 | A development-only code reader, `GET /api/dev/otp-codes`, exists only in `test` delivery mode (never in production or when hosted, note P1) and answers only the local machine. Codes are never logged. | Research R-01; note P1 |
| Emergency audit | Emergency actions are recorded in history under the system actor ICON Emergency Recovery. The account's and its sessions' `updated_by` are left unchanged rather than naming someone who did not act. | DEC-27, SET-20; constitution III |
| Recovery and forced change | Recovery by code does not clear the forced-password-change mark; only a change made with the current password does. Consistent with FR-072. | FR-019 to FR-021, FR-072 |
| Invitee's name | The invitee chooses their own name when accepting the invitation. Consistent with FR-025, FR-001 and SET-24; no approved text has an Administrator supply it. | FR-001, FR-025, SET-24 |
| Completion token | After a correct invitation or recovery code, the signed completion token is valid for 15 minutes and works once. The spec sets no limit for this step; the 5-minute limit applies to the code itself. | U2; FR-004, FR-020 |
