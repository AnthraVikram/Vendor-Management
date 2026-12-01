# Research: VM-001 Core Authentication & Directory

Technical decisions for the approved specification. No product question is decided here.

## R-01 OTP delivery (email and SMS)

- **Decision**: one delivery port (`deliver({ channel, to, purpose, code })`) with three transports: a test transport that records messages (tests and local development), an email provider transport and an SMS provider transport, both called over HTTPS with Node's built-in `fetch`. The transport is chosen by environment settings.
- **Rationale**: VM-001 §14.2 asks for the existing integration if suitable; none exists. Built-in `fetch` needs no new runtime dependency (constitution II). Tests never reach a real provider.
- **Alternatives considered**: an SMTP library (a new runtime dependency); a provider SDK (a new dependency per provider).
- **Open operational item (not a product rule)**: which email and SMS providers are used, their accounts and costs, and Indian SMS sender and template registration. Needed before pilot deployment, not before implementation. Recorded as DEC-32.

## R-02 OTP storage and limits

- **Decision**: one `otp_challenges` table for all three purposes. Codes are 6 digits from `crypto.randomInt`, stored only as an HMAC with `SESSION_SECRET`; plaintext is never stored or logged. The row holds expiry (5 minutes), wrong attempts (3), sends (initial + 3 resends), last send time (2-minute cooldown), and consumed or invalidated time.
- **Rationale**: the limits are spec rules (FR-004 to FR-008, FR-020); keeping them in the database makes them survive restarts and work under concurrent requests with row locks.

## R-03 Throttling and timing (FR-014, FR-015, FR-070)

- **Decision**: server-side, in-memory counters:
  - sign-in: per identifier and address (10 in 15 minutes) and per address (50), reset on success (FR-014, ASM-01, ASM-03);
  - code verification and resend: the per-code limits in R-02 (3 wrong attempts, 2-minute cooldown, 3 resends), plus the same per-address counter;
  - password-recovery requests and invitation-code requests: per identifier and per address, using the sign-in thresholds as the technical default, so repeated new requests cannot bypass the per-code limits.
  Refusals stay generic (FR-010). Unknown identifiers run a bcrypt comparison against a fixed hash so response time does not reveal them (FR-015).
- **Rationale**: one application process in the pilot; a shared store is not needed yet.
- **Shortcut**: counters reset on restart; move them to the database if the pilot runs more than one process.
- **Timing check (technical default, approved 2026-12-01)**: the threshold for FR-015 is a difference of less than 50 ms between median response times. Method, chosen to avoid flaky results in CI: (1) the deterministic check is a unit test that the fixed hash for unknown identifiers is created once at start-up with the same bcrypt cost as `hashPassword`; (2) an API test on the guarded test database sends 3 warm-up requests, then 20 sign-in attempts with an unknown identifier and 20 with a known identifier and a wrong password, interleaved, and asserts the two medians differ by less than 50 ms. Medians, interleaving and warm-up keep single slow requests from failing the test; the test is never retried to hide a failure.

## R-04 Security headers

- **Decision**: a small middleware sets `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, a `Content-Security-Policy` limited to the application origin, and HSTS when not on localhost (FR-069).
- **Alternatives considered**: a headers library (a new dependency for a few lines).

## R-05 Profile pictures

- **Decision**: JPEG or PNG, at most 2 MB, content checked with the existing document content checks, stored in `FILE_STORAGE_DIR`, served only through an authenticated route. The default avatar is a static asset.
- **Rationale**: VM-001 §14.2 asks for a simple, secure policy consistent with existing upload handling.

## R-06 Verified-contact uniqueness

- **Decision**: store normalised email (lower case) and normalised phone (digits, with country code) per staff member, each with a verified time. Partial unique indexes allow one verified owner per value. Unverified duplicates may exist and are flagged (SET-14 item 5).
- **Rationale**: existing phones are not unique, so a plain unique index would fail the migration.

## R-07 Transition and gates

- **Decision**: a session carries a computed mode. With no verified contact, every protected route except verification, sign-out and the current-user route returns a "verification required" refusal; this also covers sessions opened before the upgrade. With the forced-change mark, only the password-change route works (FR-072).
- **Rationale**: one check in the session middleware enforces SET-14 item 2 and FR-072 everywhere.

## R-08 History extension (DEC-20, DEC-27, SET-20)

- **Decision**: add a nullable `staff_user_id` target to `history_entries`, new actions for staff events, and a nullable `system_actor` column. `created_by` and `updated_by` both become nullable, with check constraints: either no system actor and both staff columns set, or the system actor and both staff columns null; `system_actor = 'ICON_EMERGENCY_RECOVERY'` only on `EMERGENCY_PASSWORD_RESET` (DEC-27) and `EMERGENCY_CONTACT_CORRECTION` (SET-20). The authorising custodian and the reason go in the entry's details; no temporary password or OTP.
- **Rationale**: the smallest change that records the DEC-27 and SET-20 entries without a staff account for the operator, while every other event keeps staff attribution.

## R-09 Emergency recovery support

- **Decision**: an operator-only command-line script, run by the designated deployment operator with database credentials, that (a) records a corrected contact as unverified and writes the "Emergency contact correction" system-actor history entry (SET-20), or (b) sets a temporary password, marks the account for a forced change, ends all sessions and writes the "Emergency password reset" system-actor history entry (DEC-27). The Emergency Account Recovery Register entry stays mandatory for both and is kept outside the application. It takes the affected account, reason and authorising custodian, and prints nothing secret except the temporary password to the operator's terminal for secure delivery (DEC-26.2).
- **Rationale**: DEC-25 and DEC-26 keep recovery outside the application and add no role or sign-in method.

## R-09a Completion date

- **Decision**: derive the completion date from project history: the time of the change into Completed that began the current Completed period, or creation when created as Completed (FR-055). Record a history event when a project is created as Completed, as the existing test that asserts no date is superseded.

## R-10 Directory performance

- **Decision**: measure the first page with 1,000 vendors and 200 projects on the guarded test database. Move paging into the database only if it takes longer than 2 seconds (FR-059, SET-10).
