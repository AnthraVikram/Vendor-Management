# Quickstart: validating VM-001

How to prove the module works. Implementation detail belongs in `tasks.md`.

## Prerequisites

- `npm ci`; the guarded embedded test database (see the root README, "Running tests").
- OTP delivery uses the test transport in tests; no real email or SMS is sent.

## Automated checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
```

All tests run on the guarded test database only.

## Scenarios to see pass

| Scenario | Spec reference | Expected result |
|---|---|---|
| Invite by email, verify the code, set a password, sign in | US-01, FR-001 to FR-011 | Account active; sign-in by verified email works |
| Invite by mobile | US-01, FR-002 | Code recorded by the SMS test transport |
| Wrong code three times; resend too soon; fourth resend | FR-005 to FR-008 | Blocked; refused with wait time; refused, fresh invitation needed |
| Forgot password by verified contact | US-03, FR-019 to FR-021 | New password; every session ended |
| Change email or phone | US-04, FR-028 to FR-030 | Active only after verification; last verified contact kept |
| Administrator corrects another person's contact | §15.1, DEC-24(b) | Saved unverified; active only after that person's code; history names the Administrator |
| Existing account signs in after the upgrade | §15.1, SET-14 | Must verify a contact before any other page; old sessions held at verification too |
| Emergency reset by the operator script | §15.1, DEC-25.4, FR-072 | Sessions ended; forced change at next sign-in; history actor "ICON Emergency Recovery", authorised by the custodian |
| Emergency contact correction by the operator script | §15.1, DEC-24(a), SET-20 | Contact saved unverified; history actor "ICON Emergency Recovery", action "Emergency contact correction", authorised by the custodian, with reason and time |
| Unknown identifier versus wrong password | FR-013, FR-015 | Same message; no material timing difference |
| Security headers present | FR-069 | Headers on every API response |
| Project created as Completed, reopened and completed again | FR-055 | Completion date follows the current Completed period |
| Directory with 1,000 vendors and 200 projects | FR-059, SC-010 | First page within 2 seconds |

Contracts: [contracts/http-api.md](contracts/http-api.md). Data: [data-model.md](data-model.md).
