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
| X1 | Every history reader handles entries without a staff author: `api/src/modules/client-finance/routes.ts`, `api/src/modules/dashboard/routes.ts`, `api/src/modules/history/routes.ts`, `api/src/modules/schedules/routes.ts` and the web history panel. For the two permitted system-actor events (emergency password reset and emergency contact correction) the author is shown as "ICON Emergency Recovery". | FR-064, FR-067; DEC-27, SET-20; T010, T040 |

## Scenario-to-test mapping

Added by T001.
