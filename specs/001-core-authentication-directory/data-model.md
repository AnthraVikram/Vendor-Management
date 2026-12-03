# Data model: VM-001

Additive changes to `api/prisma/schema.prisma`. Every new table has `id`, `created_at`, `created_by`, `updated_at` and `updated_by` (constitution III). Nothing is dropped; no existing value is overwritten except where the transition sets a new column.

## StaffUser (existing, changed)

| Field | Change | Rule |
|---|---|---|
| `email` | becomes optional; stays unique, lower case | FR-025, FR-026 |
| `email_verified_at` | new, nullable | null until OTP verification; null for every existing account at migration (SET-14 item 3) |
| `phone_normalized` | new, nullable | digits with country code; partial unique index where verified (FR-031) |
| `phone_verified_at` | new, nullable | |
| `picture_storage_key`, `picture_media_type` | new, nullable | FR-032 |
| `must_change_password` | new, default false | set only by the emergency reset; cleared only by a successful password change (FR-072) |
| `contact_review_required` | new, default false | set at migration for shared or unusable contacts (SET-14 item 5) |
| `phone` | unchanged column; the phone number as entered | set together with `phone_normalized` and `phone_verified_at` only when a phone is verified; existing values kept and copied by the migration |
| `role`, `password_hash`, `revoked_at` | unchanged | existing values kept (SET-14 items 1, 2, 6) |

Rule: an account is **awaiting verification** while it has no verified contact. Application rule, enforced on the server: an account activated through an invitation always has the verified contact it was invited with, and no change may remove the last verified contact (FR-026, FR-030).

Rule: a new or changed email or phone, whether entered by the staff member or by an Administrator correction, is held only in its OtpChallenge `destination` until verified. The StaffUser contact columns change only on successful verification, so no change replaces an existing contact before verification (FR-028 to FR-030, DEC-24(b)), and an account in transition keeps signing in with its stored email until a new contact is verified (AUD-15.2).

## StaffInvitation (new)

`contact_kind` (EMAIL or MOBILE), `contact_value` (normalised), `role`, `expires_at` (7 days, FR-003), `status` (PENDING, ACCEPTED, EXPIRED, REPLACED, REVOKED), `replaced_by_id`, `staff_user_id` (set on acceptance). One pending invitation per contact value. Statuses map to VM-001-FR-036 and VM-005-FR-003. REPLACED is the stored status of an invitation superseded by a fresh one (VM-001-FR-008); it is an invitation status, not an account state, and is shown with the Neutral "Replaced" treatment.

## OtpChallenge (new)

Audit attribution (technical default): `created_by` and `updated_by` are the account's own ID for recovery and contact challenges, including signed-out recovery requests, and the inviting Administrator for invitation challenges. A recovery request for an unknown identifier creates no row.

`purpose` (INVITATION, CONTACT_VERIFICATION, RECOVERY), `invitation_id` or `staff_user_id`, `channel`, `destination` (normalised), `code_hmac`, `expires_at` (5 minutes), `wrong_attempts` (blocked at 3), `send_count` (at most 4: initial plus 3 resends), `last_sent_at` (2-minute cooldown), `consumed_at`, `invalidated_at`. A newer code for the same purpose and owner invalidates the older one (FR-004).

## Session (existing, unchanged)

Ended on sign-out, revocation, any password reset (FR-016, FR-021) and own password change for other sessions (FR-018).

## HistoryEntry (existing, changed)

| Field | Change |
|---|---|
| `staff_user_id` | new nullable target (DEC-20) |
| `action` | new values: `INVITED`, `INVITATION_REPLACED`, `ACTIVATED`, `ROLE_CHANGED`, `REVOKED`, `PASSWORD_RESET`, `EMERGENCY_PASSWORD_RESET`, `EMERGENCY_CONTACT_CORRECTION`, `CONTACT_ADDED`, `CONTACT_VERIFIED`, `CONTACT_CORRECTED`, `PROFILE_EDITED`, `INVITATION_REVOKED`; existing `RESTORED` reused |
| `created_by`, `updated_by` | both become nullable |
| `system_actor` | new nullable enum with one value, `ICON_EMERGENCY_RECOVERY` |

Check constraints: either `system_actor` is null and both `created_by` and `updated_by` are set, or `system_actor` is set and both are null; `system_actor` is set only when `action` is `EMERGENCY_PASSWORD_RESET` or `EMERGENCY_CONTACT_CORRECTION` (DEC-27, SET-20; constitution III exception). Both entries target the affected account and hold the authorising custodian and the reason in their details. Every other entry keeps staff attribution in both columns. Details never contain a password, OTP or identity document (FR-068).

## Project (existing, unchanged columns)

The completion date stays derived from history (FR-055).

## Transition data migration (SET-14)

1. Copy each existing email to the same column; `email_verified_at` stays null.
2. Normalise existing phones into `phone_normalized`, unverified.
3. Set `contact_review_required` where an email is malformed or a normalised phone is shared by more than one account.
4. Leave roles, passwords, sessions, revoked state and history unchanged.

## Amendment (approved by the Product Owner, 2026-12-02; task T048)

`HistoryEntry` gains a nullable `staff_invitation_id` target (foreign key to `staff_invitations`, RESTRICT), included in `history_entries_target_ck` so each entry still has exactly one target. Invitation issuance, replacement and revocation are recorded against the invitation, attributed to the acting Administrator. Migration `20261202120200_history_invitation_target`, additive only. Staff-account and invitation history are readable by Administrators only (T046).
