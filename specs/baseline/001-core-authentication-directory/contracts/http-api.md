# HTTP API contract: VM-001

JSON over `/api`. Session cookie `sid` (HttpOnly). Every protected route checks the session and role on the server. Errors use the existing `{ message, fields? }` shape. Invitation, OTP and recovery responses never reveal whether a contact belongs to an account (FR-010).

## Public (no session)

| Method and path | Purpose | Notes |
|---|---|---|
| `POST /auth/login` | Sign in with verified email or mobile and password | Changed: accepts either identifier; throttled; same refusal for unknown, wrong and revoked (FR-011 to FR-015). Transition sign-in per §15.1 |
| `POST /auth/invitations/verify` | Verify an invitation code | New (FR-004, FR-005) |
| `POST /auth/invitations/resend` | Resend the invitation code | New; cooldown and cap (FR-006, FR-007) |
| `POST /auth/invitations/complete` | Set the password after verification | New (FR-009) |
| `POST /auth/recovery` | Request a recovery code | New; generic response (FR-019) |
| `POST /auth/recovery/verify`, `POST /auth/recovery/resend`, `POST /auth/recovery/complete` | Verify, resend, set the new password | New; ends all sessions (FR-020, FR-021) |

## Signed-in staff

| Method and path | Purpose | Notes |
|---|---|---|
| `GET /auth/me` | Current user | Adds verified contacts, picture link, and the verification or forced-change mode |
| `POST /auth/logout` | Sign out | Unchanged |
| `POST /auth/password` | Change own password with the current one | Changed: ends other sessions (FR-018); clears the forced-change mark (FR-072) |
| `PATCH /auth/profile` | Edit own name | New (FR-027) |
| `POST /auth/contacts`, `POST /auth/contacts/verify`, `POST /auth/contacts/resend` | Add or change email or phone, or start verification of the account's stored unverified email or phone (transition, AUD-15.2 and AUD-15.3), and verify it | New (FR-028 to FR-031); allowed while the verification gate applies |
| `PUT /auth/picture`, `DELETE /auth/picture`, `GET /auth/picture/:staffId` | Upload, replace or remove own picture (US-04 scenario 4); read a picture | New; authenticated read (FR-032). Read scope (any signed-in staff member) is a technical recommendation for showing pictures in the interface, not an approved product permission; VM-001 does not define who may see other staff members' pictures |

## Administrator only (`/staff`)

| Method and path | Purpose | Notes |
|---|---|---|
| `GET /staff` | Staff and invitations with statuses | Changed: statuses per FR-036 and VM-005-FR-003; transition list (AUD-15.7) |
| `POST /staff/invitations` | Invite by email or mobile with a role | New (FR-001) |
| `POST /staff/invitations/:id/replace` | Issue a fresh invitation | New (FR-008) |
| `POST /staff/invitations/:id/revoke` | Revoke a pending invitation | New (SET-22); only a PENDING invitation; its code is invalidated; history recorded |
| `POST /staff` | Direct account creation | Removed (SET-21): the route no longer exists and returns 404; new staff join by invitation |
| `PATCH /staff/:id` (`role`, `revoked`, `password`) | Existing administration: change another person's role, revoke and restore, reset another person's password | Existing route kept; history now recorded (FR-041). `phone` and `name` are no longer accepted: contacts change only through `POST /staff/:id/contacts` (DEC-24(b)) and names only through the person's own profile (SET-24). A password for one's own account is refused here (FR-022) |
| `POST /staff/:id/contacts` | Correct email or add or change mobile | New (DEC-24(b)); saved unverified |

## Operator script (not HTTP)

`api/scripts/emergency-reset.ts`: contact correction or password reset outside sign-in (DEC-24(a), DEC-25.4), run by the designated deployment operator.

## Unchanged

Vendors, categories, projects, search and history routes keep their contracts; history responses gain staff-target and system-actor entries.
