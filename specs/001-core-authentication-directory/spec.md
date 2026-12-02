# Feature Specification 001 — Core Authentication & Directory

**Product:** Vendor Management System (VM System)  
**Client:** ICON Design Consultants  
**Module:** VM-001  
**Phase:** Pilot  
**Version:** 1.0  
**Status:** APPROVED — PRODUCT OWNER  
**Approval authority:** Product Owner, ICON Design Consultants  
**Feature directory:** `specs/001-core-authentication-directory`  
**PRD coverage:** FR-01, FR-02, FR-03, FR-13, FR-14, FR-15 (search portion), and sections 9.1 and 9.6.

---

## 1. Purpose

This module provides staff identity, authentication, access control, the shared vendor and project directories, global search, and the shared audit-history foundation for the internal ICON Vendor Management System.

It supports only the three approved staff roles:

- ADMINISTRATOR
- OFFICE_TEAM
- ACCOUNTANT

The system is an internal staff application. Vendor and client accounts are not included.

The purpose of this module is to establish a reliable foundation for staff access and the core business records used throughout the Vendor Management System.

## Clarifications

### Session 2026-12-02

- Q: Must the screens of this module look like the uploaded POC screenshots? → A: Yes, exactly. Every screen this module adds or changes follows VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043: it matches its screenshot in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) at the screenshot's width, has no dead space and fits the screen, and a screen without a screenshot is approved by the Product Owner as a mock-up before it is built.

## 2. Scope and ownership

### 2.1 In scope

- Staff invitations, OTP verification and initial password setup.
- Sign-in, sign-out, sessions, password changes and forgotten-password recovery.
- Staff profiles and profile-picture upload.
- Administrator staff management and role enforcement.
- Vendor and project master records and directories.
- Vendor/project search, filters, sorting, paging, archive and restore.
- Global search.
- Shared audit-history framework.
- Vendor and project history events.

### 2.2 Owned by other modules

| Area | Owner |
|---|---|
| Vendor-project links, sections, section assignments, operational health/progress and existing operational summaries | VM-004 |
| Milestones, tasks, progress, milestone-level vendor responsibility, vendor schedules and their pricing, delays and coordination issues | VM-002 |
| Imports, documents, retention and client advance entry journey | VM-003 |
| Client financial rules, balances, approvals, receipts and financial history | VM-006 |
| Application shell, navigation, visual design, responsive presentation, forms and accessibility | VM-005 |
| Vendor quotations through comparison and selection (future/deferred) | VM-008 |
| Vendor purchase orders, commitments and payment-side management (future/deferred) | VM-007 |
| GST/tax compliance rules (future/deferred) | VM-009 |
| New cross-project analytics (future/deferred) | VM-010 |

Other modules must use the shared staff, vendor, project and audit foundations rather than creating duplicate records or incompatible systems.

## 3. Approved product decisions

All decisions in this section have been reviewed and approved by the Product Owner.

### 3.1 Invitations and activation

1. Only an Administrator can invite a staff member.
2. An invitation can use either an email address or a mobile number. One contact method is sufficient.
3. OTP delivery is automatic:
   - Email invitation: OTP is sent by email.
   - Mobile invitation: OTP is sent by SMS.
4. An invitation is valid for 7 days.
5. An invitation OTP is valid for 5 minutes.
6. Each OTP permits a maximum of 3 incorrect attempts.
7. OTP resend cooldown is 2 minutes.
8. A maximum of 3 OTP resends is allowed per invitation, in addition to the initial OTP.
9. After all 3 resends are used, only an Administrator can issue a fresh invitation.
10. After successful OTP verification, the invitee sets their own password.
11. Normal sign-in uses a verified email address or verified mobile number and password.
12. OTP is not required for every normal login.

### 3.2 Staff profile

The basic staff profile contains:

- **Profile picture:** Optional simple image upload. A default person/avatar character is displayed when no picture is uploaded.
- **Name:** Required.
- **Email:** Optional individually.
- **Phone number:** Optional individually.

At least one verified contact method (email or phone) must always be present.

Staff can update their own name, email, phone number and profile picture after logging in.

Any newly added or changed email address or phone number must be verified by OTP before becoming an active contact method.

A staff member cannot remove their last verified contact method before another contact method has been verified.

Profile-picture cropping, filters and editing tools are not required for the pilot.

### 3.3 Passwords and sessions

- Changing one's own password requires the current password.
- Forgot-password recovery uses the same OTP rules as invitation verification.
- OTP recovery rules are:
  - 5-minute validity.
  - Maximum 3 incorrect attempts.
  - 2-minute resend cooldown.
  - Maximum 3 resends.
- A successful password reset invalidates all existing sessions for that staff member.
- The staff member must sign in again after a successful password reset.
- An Administrator can reset another staff member's password without knowing that person's current password.
- Staff sessions last up to 7 days unless signed out, revoked or invalidated by a password reset.
- Password validation should follow common, straightforward industry-standard practices without arbitrary composition rules or unnecessary complexity.

## 4. Roles and permissions

| Action | Administrator | Office Team | Accountant |
|---|---|---|---|
| Sign in and sign out | Yes | Yes | Yes |
| Change own password | Yes | Yes | Yes |
| Recover forgotten password | Yes | Yes | Yes |
| View and update own profile and picture | Yes | Yes | Yes |
| View vendors and projects | Yes | Yes | Yes |
| Create, edit, archive and restore vendors | Yes | Yes | Yes |
| Create, edit, archive and restore projects | Yes | Yes | Yes |
| Search directories and read history | Yes | Yes | Yes |
| Invite staff and assign roles | Yes | No | No |
| Revoke and restore staff accounts | Yes | No | No |
| Change another person's role | Yes | No | No |
| Reset another person's password | Yes | No | No |
| Correct another person's email or mobile number (active only after their OTP verification; Section 15.1, DEC-24(b)) | Yes | No | No |
| Change own role | No | No | No |
| Change another person's name (SET-24) | No | No | No |

A signed-out, expired-session or revoked user must be denied access to protected application data and actions.

Authentication and authorization must be enforced server-side on every protected request. Hiding interface controls is not sufficient authorization.

## 5. User stories and acceptance scenarios

### US-01 — Join through an invitation (Priority P1)

As an invited staff member, I want to verify my invitation and set my own password so that I can securely access the application.

Acceptance scenarios:

1. Given an Administrator invites a staff member using an email address, when the invitation is issued, then the system sends an OTP to that email address.
2. Given an Administrator invites a staff member using a mobile number, when the invitation is issued, then the system sends an OTP by SMS to that mobile number.
3. Given a valid invitation, when the invitee enters the correct OTP within 5 minutes, then the invitation contact is verified and the invitee can set a password.
4. Given an expired invitation, when the invitee attempts to continue, then the invitation is refused and the invitee is directed to contact an Administrator for a fresh invitation.
5. Given an OTP older than 5 minutes, when it is submitted, then it is refused.
6. Given an OTP entered incorrectly 3 times, then that OTP is blocked.
7. Given an OTP was sent less than 2 minutes ago, when another OTP is requested, then the resend is refused and the remaining wait is shown.
8. Given an invitation, when 3 resends have already been used, then another resend is refused.
9. Given all 3 resends have been exhausted, then only an Administrator can issue a fresh invitation.
10. Given successful OTP verification, when the invitee sets a valid password, then the account can be activated and used for normal sign-in.
11. Given an invitation or OTP has already been successfully used, when it is reused, then it is refused.

### US-02 — Sign in and manage sessions (Priority P1)

As a staff member, I want to sign in using my verified email or mobile number and password and manage my own session.

Acceptance scenarios:

1. Given an active account, when the correct verified email or mobile number and password are entered, then the staff member is signed in with their assigned role.
2. Given an unknown identifier, wrong password or revoked account, when sign-in is attempted, then the same generic refusal is shown.
3. Given repeated failed attempts, when the rate limit is reached, then further attempts are temporarily refused without revealing whether the account exists.
4. Given a staff member is signed in on two devices, when they change their password on one device, then the current session may remain active and all other sessions are invalidated.
5. Given a signed-in staff member, when they choose Switch user and confirm, then their session ends and the sign-in screen identifies who signed out.
6. Given a staff session, when 7 days have elapsed, then the session expires and the staff member must sign in again.
7. Given a staff member signs out, when a protected request is made using the old session, then it is refused.
8. Given an Administrator revokes an account, when that account makes its next request, then access is refused.

### US-03 — Change or recover password (Priority P1)

As a staff member, I want to change my password securely or recover it if forgotten.

Acceptance scenarios:

1. A signed-in staff member must provide their current password before changing it.
2. A staff member who has forgotten their password can request recovery using a verified email or mobile number.
3. The recovery OTP follows the same rules as invitation OTPs.
4. After successful OTP verification, the staff member can set a new password.
5. A successful password reset invalidates all existing sessions and requires fresh sign-in.
6. An Administrator can reset another staff member's password without knowing that person's current password.
7. Password recovery responses must not reveal whether an email address or mobile number belongs to an existing account.

### US-04 — Maintain my staff profile (Priority P1)

As a staff member, I want to maintain my basic profile so that my contact information and identity remain current.

Profile fields:

| Field | Requirement |
|---|---|
| Profile picture | Optional image upload. Show default person/avatar when absent. |
| Name | Required |
| Email | Optional individually |
| Phone number | Optional individually |

Acceptance scenarios:

1. After first successful sign-in, a staff member can open their profile and enter or update their name, email and phone number.
2. A staff member can upload a profile picture from their device.
3. If no profile picture exists, the interface displays the default person/avatar character.
4. A staff member can replace or remove their profile picture.
5. A profile cannot be saved with both email and phone number empty.
6. A newly added or changed email address must be verified by OTP before becoming active.
7. A newly added or changed phone number must be verified by OTP before becoming active.
8. A staff member must retain at least one verified contact method.
9. A contact already assigned to another staff account cannot be verified for the current account.
10. Profile updates must not change the staff member's identity, role, historical attribution or existing records.
11. Staff can update only their own profile.

### US-05 — Manage staff access (Priority P1)

As an Administrator, I want to invite, update, revoke and restore staff accounts so that application access remains controlled.

Acceptance scenarios:

1. An Administrator can invite a staff member using an email address or mobile number and assign exactly one approved role.
2. The invited staff member sets their own password after verifying the invitation OTP.
3. An Administrator can view invitation and account status.
4. An Administrator can revoke a staff account, invalidating all its sessions.
5. An Administrator can restore a previously revoked staff account.
6. Restoring an account does not restore old sessions.
7. An Administrator can change another staff member's role.
8. An Administrator can reset another staff member's password.
9. An Office Team member or Accountant who directly calls a staff-management endpoint is refused by the server.
10. No operation may leave the system with zero active Administrators, including concurrent operations.
11. Self-registration is not available.
12. Given an Administrator, when they try to create a staff account directly with a password, then it is refused; only an invitation creates an account (SET-21).
13. An Administrator can revoke a pending invitation; its code no longer works and the invitation shows as Revoked (SET-22).
14. An Administrator cannot change another staff member's name; staff change their own name through their profile (SET-24).

### US-06 — Maintain one searchable vendor directory (Priority P1)

Staff maintain each vendor once and can find vendor records quickly.

Acceptance scenarios:

1. A vendor can be saved with a name, phone number and category.
2. A saved vendor can be found by name, phone, contact person, service and material.
3. Missing or invalid required fields are clearly identified and nothing is saved until corrected.
4. A GSTIN already assigned to another vendor causes the save to be refused.
5. A duplicate phone number produces a warning and requires confirmation before saving.
6. Changes to vendor ratings retain previous scores, comments, dates and authors.
7. Archived vendors remain listed in the Archived view and can be opened and restored.
8. More than 50 matching vendors are displayed in batches of 50, with the total count and Show more option.

### US-07 — Maintain one project directory with reliable completion dates (Priority P1)

Staff maintain project records and can tell when a project was completed.

Acceptance scenarios:

1. A new project requires a name and defaults to Planned unless another valid status is selected.
2. When a project changes to Completed, its completion date is the date of that status change.
3. When a project is created directly as Completed, its completion date is its creation date.
4. When a Completed project is reopened, its current completion date is cleared.
5. When a reopened project is completed again, a new completion event is recorded and the earlier event remains in history.
6. Editing other fields, archiving or restoring a Completed project does not change its completion date.
7. An expected completion date earlier than the start date is rejected.
8. Completion date is system-derived and cannot be entered manually.

### US-08 — Find records quickly (Priority P2)

Staff can search vendors and projects from any application page.

Acceptance scenarios:

1. Global search returns up to 5 matching vendors and 5 matching projects.
2. Vendor search covers names and phone numbers.
3. Project search covers project names and client names.
4. Archived results are clearly marked.
5. Selecting a result opens the corresponding record.
6. Signed-out users cannot use global search.
7. Special characters are handled safely and literally.

### US-09 — Trace who changed what (Priority P2)

Staff can read a reliable history of important changes.

Acceptance scenarios:

1. History shows the actor, timestamp, action and target record.
2. For edits, history shows changed fields and previous/new values where available and appropriate.
3. All active roles can read history, subject to VM-006 financial visibility rules.
4. No user can edit or delete a history entry through the application.
5. History entries are not fabricated for events that occurred before recording began.

## 6. Functional requirements

### 6.1 Invitations and activation

- **VM-001-FR-001 — Administrator-issued invitations:** An Administrator MUST be able to invite a staff member using either an email address or mobile number. One contact method is sufficient. The invitee MUST be assigned exactly one of the three approved roles. Self-registration MUST NOT be available. Invitation is the only way to create a new staff account: an Administrator MUST NOT create an account directly or set a new staff member's password (SET-21). Existing accounts are migrated under Section 15.1.
- **VM-001-FR-002 — Invitation delivery:** The system MUST automatically deliver the invitation OTP using the method selected by the Administrator: email for an email invitation and SMS for a mobile invitation.
- **VM-001-FR-003 — Invitation validity:** An invitation MUST remain valid for 7 days from issuance.
- **VM-001-FR-004 — OTP validity and use:** An invitation OTP MUST expire after 5 minutes, MUST be single-use and MUST be invalidated after successful verification or replacement by a newer OTP.
- **VM-001-FR-005 — OTP attempt limit:** A maximum of 3 incorrect attempts MUST be allowed for each OTP. After the third incorrect attempt, that OTP MUST be blocked.
- **VM-001-FR-006 — OTP resend cooldown:** The system MUST enforce a minimum 2-minute cooldown between OTP sends for the same invitation.
- **VM-001-FR-007 — OTP resend limit:** A maximum of 3 resends MUST be allowed per invitation, in addition to the initial OTP.
- **VM-001-FR-008 — Fresh invitation after resend exhaustion:** Once the resend allowance is exhausted, only an Administrator MUST be able to issue a fresh invitation. A fresh invitation MUST invalidate previous outstanding invitation tokens and OTPs for that staff identity/invitation and start a new 7-day invitation period and OTP allowance.
- **VM-001-FR-009 — Initial password setup:** After successful invitation OTP verification, the invitee MUST be able to create their own password. The account MUST become active after the required activation steps are completed.
- **VM-001-FR-010 — Generic invitation responses:** Invitation, OTP and recovery responses MUST avoid disclosing whether an email address or mobile number belongs to an existing staff account.

### 6.2 Sign-in, sessions and passwords

- **VM-001-FR-011 — Password sign-in:** Active staff MUST be able to sign in using either their verified email address or verified mobile number and password. OTP MUST NOT be required for every normal sign-in. Transition exception: an existing account's first sign-in after the upgrade uses its existing, unverified email and password only to reach mandatory contact verification (Section 15.1, AUD-15.2).
- **VM-001-FR-012 — Sign-out:** Staff MUST be able to sign out. A signed-out session MUST no longer authorize protected requests.
- **VM-001-FR-013 — Failed sign-in response:** Unknown identifier, incorrect password and revoked account MUST receive the same generic refusal.
- **VM-001-FR-014 — Sign-in rate limiting:** Retain the baseline limits of 10 failed attempts for the same identifier and network address within 15 minutes, or 50 failed attempts from one network address within 15 minutes. Further attempts MUST be temporarily refused without revealing whether the identifier exists. A successful sign-in MUST clear the applicable failure counter.
- **VM-001-FR-015 — Timing consistency:** Authentication handling MUST avoid a material response-time difference between an unknown identifier and a known identifier with an incorrect password.
- **VM-001-FR-016 — Session duration:** Staff sessions MUST remain valid for up to 7 days. Sign-out, account revocation and password reset MUST invalidate the relevant sessions.
- **VM-001-FR-017 — Session protection:** Session credentials MUST be protected from browser-script access and transmitted securely. No API response may expose a password, password hash, OTP secret or session secret.
- **VM-001-FR-018 — Own password change:** A signed-in staff member MUST be able to change their password only after providing their current password. On success, the current session may remain active and all other sessions for that staff member MUST be invalidated.
- **VM-001-FR-019 — Forgot-password recovery:** A staff member MUST be able to request password recovery using a verified email address or verified mobile number.
- **VM-001-FR-020 — Recovery OTP rules:** Password-recovery OTPs MUST use the same rules as invitation OTPs: 5-minute validity, 3 incorrect attempts per OTP, 2-minute resend cooldown and a maximum of 3 resends per recovery request. A recovery OTP MUST be single-use.
- **VM-001-FR-021 — Password reset session invalidation:** After a successful self-service password reset or an Administrator-initiated password reset, all existing sessions for the affected staff member MUST be invalidated and a fresh sign-in MUST be required.
- **VM-001-FR-022 — Administrator password reset:** An Administrator MUST be able to reset another staff member's password without knowing that person's current password. This MUST NOT permit an Administrator to bypass the normal current-password requirement when changing their own password.
- **VM-001-FR-023 — Switch user:** Switch user MUST ask for confirmation, end the current session as sign-out does and return to sign-in. The application MUST NOT impersonate another user or store passwords in the browser.
- **VM-001-FR-072 — Forced password change after emergency reset:** After an emergency password reset under Section 15.1 (DEC-25.4), the account MUST be marked as requiring a password change. Until the password is changed through VM-001-FR-018, using the temporary password as the current password, the staff member MUST NOT reach normal application pages. The mark MUST clear only after a successful password change. Existing sessions MUST be invalidated as for any password reset (VM-001-FR-016, FR-021). The temporary password MUST NOT be stored in plaintext or appear in history (VM-001-FR-068). This adds no sign-in method or role.
- **VM-001-FR-024 — Own role protection:** No staff member, including an Administrator, may change their own role.

### 6.3 Staff profile and contact verification

- **VM-001-FR-025 — Basic profile:** Each staff member MUST have a profile containing a name, optional email, optional phone number and optional profile picture.
- **VM-001-FR-026 — At least one contact method:** A staff profile MUST have at least one verified contact method: email or phone number. Both are not required.
- **VM-001-FR-027 — Self-service profile editing:** A signed-in staff member MUST be able to update their own name, email, phone number and profile picture.
- **VM-001-FR-028 — Verify changed email:** A newly added or changed email address MUST be verified by OTP sent to that email address before it becomes an active verified contact method.
- **VM-001-FR-029 — Verify changed phone:** A newly added or changed phone number MUST be verified by OTP sent to that number before it becomes an active verified contact method.
- **VM-001-FR-030 — Preserve a verified contact:** The system MUST NOT allow a staff member to remove or replace their last verified contact until another contact has been successfully verified.
- **VM-001-FR-031 — Unique staff contacts:** A contact method MUST NOT be verified or assigned to more than one staff identity. Email and phone values MUST be normalized consistently for uniqueness and authentication checks.
- **VM-001-FR-032 — Profile picture upload:** A staff member MUST be able to upload a profile picture from their device. The system MUST validate the uploaded file type and size and store it safely. If no picture is available, the interface MUST show the standard default person/avatar character. Cropping and image editing are not required for the pilot.
- **VM-001-FR-033 — Stable staff identity:** Updating a staff member's name or contact details MUST NOT create a new staff identity, change their role, alter existing records or change historical attribution.
- **VM-001-FR-034 — Profile access:** Staff MUST be able to edit only their own profile. An Administrator MUST NOT change another staff member's name (SET-24). Staff-management permissions remain Administrator-only. Exception: an Administrator may correct another staff member's email or add or change their mobile number, during and after migration (Section 15.1, AUD-15.4 and DEC-24(b)); the new contact becomes active only after that staff member verifies it by OTP.

### 6.4 Staff accounts and permissions

- **VM-001-FR-035 — Staff administration:** An Administrator MUST be able to view staff accounts, issue invitations, assign roles, revoke and restore accounts, change another staff member's role and reset another staff member's password.
- **VM-001-FR-036 — Invitation status:** Administrators MUST be able to distinguish pending, accepted/active, expired and revoked invitations/accounts.
- **VM-001-FR-037 — Revocation:** A revoked staff member MUST be refused on their next protected request. Their existing sessions MUST be invalidated. Records they created MUST remain attributed to them.
- **VM-001-FR-038 — Restoration:** Restoring a staff account MUST NOT restore previously revoked sessions. The staff member MUST sign in again.
- **VM-001-FR-039 — Server-side authorization:** The server MUST check authentication and role for every protected request. Every active role may view and change vendors and projects. Only Administrators may manage staff accounts and invitations.
- **VM-001-FR-040 — Last Administrator protection:** Any change that would leave the system with no active Administrator MUST be refused, including concurrent changes.
- **VM-001-FR-041 — Audit staff changes:** Invitation issuance, invitation replacement, invitation revocation, activation, role changes, account revocation, restoration, password resets and relevant profile/contact changes MUST be recorded in the shared history/audit framework without recording secrets or OTP values.

### 6.5 Vendor directory

- **VM-001-FR-042 — Vendor lifecycle:** Staff MUST be able to create, view, edit, search, filter, archive and restore vendors. An archived vendor MUST remain openable with its notes, ratings and links.
- **VM-001-FR-043 — Vendor record:** A vendor MUST be stored once and support contact details, categories, locations, services, materials, rates, GST details, manpower, rating and notes. Vendor name, one phone number and one category are required. Each missing or invalid field MUST be explained and nothing saved until corrected.
- **VM-001-FR-044 — Vendor search and filters:** Vendor search MUST match name, phone, contact person, services and materials. Filters MUST cover category, location, availability, linked project and archived state, and MUST be combinable.
- **VM-001-FR-045 — Vendor list information:** Each listed vendor MUST show name, contact person, phone, categories, locations, availability, project count and archived marker.
- **VM-001-FR-046 — Shared categories:** Vendor categories MUST come from one shared list, be matched without regard to case and be reused with their stored display name.
- **VM-001-FR-047 — Ratings and notes:** A rating MUST be a whole number from 1 to 5 or empty. Earlier scores, comments, dates and authors MUST remain readable. Notes MUST support past work, reliability, coordination and general, and retain text, date and author.
- **VM-001-FR-048 — Manpower:** Manpower MUST support an optional team size (whole number, zero or more), availability (Available, Limited or Unavailable) and note. It MUST NOT guarantee availability or block scheduling.
- **VM-001-FR-049 — Indicative rates:** An indicative rate MUST contain a label, an amount in Indian rupees of zero or more with at most two decimal places, and a unit.
- **VM-001-FR-050 — GST registration data:** A GST-registered vendor MUST have a GSTIN; an unregistered vendor MUST NOT. A GSTIN MUST NOT be stored on two vendors. Tax calculation and GST compliance workflows belong to VM-009, not this directory module.
- **VM-001-FR-051 — Duplicate vendor phone warning:** A phone number already used by another vendor MUST produce a warning and be saved only after explicit confirmation.
- **VM-001-FR-052 — Vendor profile presentation:** Vendor profile information MUST be grouped under clear headings without removing existing fields or actions. Visual presentation is governed by VM-005.

### 6.6 Project directory

- **VM-001-FR-053 — Project lifecycle:** Staff MUST be able to create, view, edit, archive and restore projects. A project name is required. Status MUST be one of Planned, Active, On hold or Completed, independent of archive state. An archived project MUST remain openable with its records.
- **VM-001-FR-054 — Project dates:** A project MAY have a start date and expected completion date, entered by staff and independent of milestone target dates. Dates MUST be interpreted/displayed in IST. An expected completion date before the start date MUST be refused, naming both fields. Each date change MUST be recorded in history.
- **VM-001-FR-055 — Completion date:** A Completed project's completion date MUST be the date, in IST, of the change into Completed that began its current Completed period, or its creation date when it was created as Completed and its status has not changed since. The exact event time MUST remain readable in history. A project not currently Completed MUST have no current completion date. Reopening and completing again MUST create a new completion event while retaining earlier history. Other edits, archiving and restoring MUST NOT change the completion date. Where reliable history cannot establish the date, the project MUST show Completed without a date. Completion MUST NOT be entered manually.
- **VM-001-FR-056 — Project directory information:** The project directory MUST show name, client, status, dates, vendor count, progress, health, overdue count, earliest open deadline and archived marker. Search MUST cover name, client and site. Existing status, overdue and due-in-7-days filters MUST combine.
- **VM-001-FR-057 — Sorting and view preference:** Vendors MUST sort by name, category, availability and project count; projects by name, status, expected completion and progress; default sort is name ascending. Sort and view choice MUST be remembered in that browser only. Search text and filters start empty on each visit except filters explicitly carried in a link.
- **VM-001-FR-058 — Paging:** Lists MUST show 50 records at a time with Show more and state the matching total.
- **VM-001-FR-059 — Directory performance:** Directory response MUST be measured with at least 1,000 vendors and 200 projects. If the first page takes more than 2 seconds, paging MUST be moved into the database without changing visible behaviour.
- **VM-001-FR-060 — Active and archived views:** Vendors and projects MUST each offer Active and Archived views with counts. Archiving and restoring MUST NOT change assignments, documents, schedules or history.

### 6.7 Global search and shared history

- **VM-001-FR-061 — Global search:** Global search MUST cover vendor names and phone numbers and project names and client names, showing up to 5 vendors and 5 projects. Archived results MUST be marked.
- **VM-001-FR-062 — Search authorization:** Global search MUST be available only to authenticated staff.
- **VM-001-FR-063 — Search literal handling:** Search input containing special characters MUST be treated safely and literally.
- **VM-001-FR-064 — Shared audit framework:** The module MUST provide a shared audit-history framework that other modules can use to record their named events. Other modules MUST write through the shared framework rather than creating separate, incompatible audit histories.
- **VM-001-FR-065 — Vendor/project history:** History MUST record vendor and project create, edit, archive and restore events, with actor, time and relevant old/new values for edits.
- **VM-001-FR-066 — Cross-module events:** The shared history MUST support events from documents, imports, advances and other modules as specified by their owning module. No event may be fabricated for activity that occurred before history recording began.
- **VM-001-FR-067 — Read-only history:** Every active role MUST be able to read history, subject to financial amount visibility rules owned by VM-006. No user may edit or delete history entries through the application.
- **VM-001-FR-068 — Audit secret exclusion:** Audit history MUST NOT store passwords, password hashes, OTP values, session secrets or other authentication secrets.

### 6.8 Security and request protections

- **VM-001-FR-069 — Browser security protections:** Application responses MUST include appropriate protections against content-type sniffing, framing by other sites and referrer leakage; enforce HTTPS transport protections in production; and restrict scripts and other content to trusted application origins using a suitable content security policy.
- **VM-001-FR-070 — Authentication abuse protection:** Sign-in, OTP verification, OTP resend and password recovery MUST be rate-limited. Limits and temporary blocks MUST be enforced server-side.
- **VM-001-FR-071 — Safe errors:** Authentication and account-management errors MUST be understandable without exposing account existence, credentials, internal secrets or unnecessary implementation details.
- **VM-001-FR-073 — Screenshot match:** Every screen this module adds or changes MUST look like the uploaded POC screenshots in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`), as VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043 define: an exact match at the screenshot's width where a screenshot exists, no dead space, and Product Owner approval of a mock-up before any screen without a screenshot is built. A screen is not complete until its side-by-side comparison is signed off by the Product Owner.

## 7. Key entities and data concepts

- **Staff member:** Stable identity, name, role, account status, verified contact methods, optional profile picture and relevant timestamps.
- **Staff invitation:** Invitee contact method, assigned role, issue/expiry status, resend count, invitation state and relevant audit references. Invitation secrets are not exposed.
- **OTP challenge:** Purpose (invitation, contact verification or password recovery), destination, secure verifier, expiry, attempt count, resend count, cooldown and consumed/invalidated state. OTP plaintext is not persisted.
- **Session:** Belongs to one staff member and includes expiry and revocation state. Session secret is not readable by page scripts.
- **Vendor:** Vendor identity and contact details, categories, locations, services, materials, rates, GST details, manpower, ratings and notes.
- **Project:** Project identity, name, client name, site, description, status, optional dates and archived state. Completion date is derived from the current completion event/history.
- **History entry:** Target record, action, actor, timestamp, changed fields and relevant details. Authentication secrets are excluded.

## 8. Validation and exceptional states

| Situation | Expected result |
|---|---|
| Not signed in, session expired or revoked | Refuse protected request and return user to sign-in |
| Account revoked while session is open | Refuse the next protected request |
| Invitation expired | Refuse activation and direct invitee to Administrator for a fresh invitation |
| OTP expired, already used or invalidated | Refuse verification and explain that a new OTP is needed |
| Third incorrect OTP attempt | Block that OTP |
| Resend requested before cooldown | Refuse and show remaining wait |
| Three resends already used | Refuse further resend; Administrator must issue fresh invitation |
| Invalid or duplicate staff contact | Refuse change/verification with a clear message |
| Both staff email and phone are empty | Refuse profile save |
| Attempt to remove last verified contact | Refuse until another contact has been verified |
| Invalid profile picture | Refuse upload with a clear file validation message |
| Role not allowed | Refuse with a plain message and return no protected data |
| Invalid vendor/project input | Identify each field problem; save nothing |
| Duplicate vendor GSTIN | Refuse and identify the conflict |
| Duplicate vendor phone | Warn; require explicit confirmation |
| Expected project completion before start date | Refuse and identify both fields |
| Record changed or already in requested state | Refuse safely and show current state where appropriate |
| No active Administrator would remain | Refuse the change, including concurrent requests |

## 9. Security, privacy and accessibility

1. Passwords MUST be stored as secure password hashes, never plaintext.
2. OTP values MUST not be stored in plaintext or written to application logs.
3. Session credentials MUST be protected using secure cookie settings and MUST not be readable by page scripts.
4. Protected API routes MUST enforce authentication and authorization server-side.
5. Staff contact methods MUST be verified before being used for login or account recovery, except for the transition sign-in in Section 15.1 (AUD-15.2), which leads only to contact verification.
6. Authentication and recovery responses MUST not reveal whether an account exists.
7. Profile picture uploads MUST be validated and stored safely. Only supported image formats and reasonable file sizes should be accepted; use the existing application's upload limits where already established.
8. Application responses MUST use appropriate security headers and HTTPS in production.
9. Audit history MUST exclude authentication secrets.
10. Accessibility and visual presentation follow VM-005. This specification does not define a separate visual design system.

## 10. Success criteria

- **SC-001:** 100% of staff-management attempts by non-Administrators are refused, including direct API requests.
- **SC-002:** An invited staff member can complete invitation verification and password setup using either email or mobile invitation.
- **SC-003:** Invitation OTP expiry, attempt limit, resend cooldown and resend cap are enforced exactly as specified.
- **SC-004:** A staff member can sign in using either verified email or verified mobile number and password.
- **SC-005:** A staff member can maintain a profile with at least one verified contact method and an optional profile picture.
- **SC-006:** A staff member can change their password with current-password verification or recover it using OTP; successful reset invalidates all existing sessions.
- **SC-007:** Revoked staff accounts cannot access protected routes on their next request.
- **SC-008:** A staff member can find a known vendor or project within 15 seconds in representative pilot use.
- **SC-009:** Every project completed or created as Completed after this module is delivered has a reliable completion date unless the historical event cannot be established.
- **SC-010:** With 1,000 vendors and 200 projects, directory first-page responses complete within 2 seconds under the agreed test environment.
- **SC-011:** All existing automated tests for preserved module behaviour continue to pass, except assertions explicitly superseded by approved requirements and updated tests.

## 11. Required test coverage

Tests MUST cover:

- Invitation by email and invitation by mobile number.
- Invitation expiry at 7 days.
- OTP expiry at 5 minutes.
- Three incorrect OTP attempts and blocking on the third failure.
- Two-minute resend cooldown.
- Three permitted resends, with a fourth refused.
- Fresh invitation issued by Administrator after resend exhaustion; old invitation/OTP invalidated.
- OTP single-use behaviour.
- Successful invitation verification followed by password creation and sign-in.
- Sign-in by verified email and by verified mobile number.
- Generic response for unknown identifier, wrong password and revoked account.
- Sign-in rate-limit window and reset after successful sign-in.
- Password change requiring current password.
- Forgot-password OTP flow using invitation OTP rules.
- Password reset invalidating all sessions.
- Administrator reset of another staff member's password.
- Forced password change after an emergency reset (VM-001-FR-072): normal pages refused until the password is changed, the mark cleared only by a successful change, sessions invalidated, and no temporary password in history.
- Profile requiring at least one verified contact method.
- Adding/changing email and phone requiring OTP verification.
- Duplicate staff email/phone prevention.
- Preventing removal of the last verified contact.
- Profile picture upload validation and default avatar behaviour.
- Profile update preserving staff identity, role and historical attribution.
- Concurrent Administrator revocation and last-Administrator protection.
- Restoring an account without restoring old sessions.
- Server-side permission checks for all roles.
- Vendor and project create, edit, search, archive and restore.
- Vendor duplicate GSTIN refusal and duplicate phone confirmation.
- Vendor rating history retention.
- Project completion, reopening and recompletion date behaviour.
- Project created directly as Completed.
- Project whose creation predates history recording.
- Directory paging and performance with 1,000 vendors and 200 projects.
- Global search result limits and archived markers.
- Literal handling of search special characters.
- Read-only audit history and exclusion of authentication secrets.

## 12. Dependencies and integration contracts

- **VM-005:** Provides the application presentation layer, profile and form presentation, navigation, responsive behaviour and accessibility implementation.
- **VM-004:** Consumes staff identity/roles and vendor/project records for vendor-project relationships, sections, assignments and operational visibility.
- **VM-002:** Consumes shared project and staff foundations for milestones, tasks, vendor schedules and their pricing, and delays.
- **VM-003:** Uses shared staff identity, project/vendor references and audit-history framework for imports, documents and client advance entry.
- **VM-006:** Uses shared staff identity and audit-history framework; financial visibility in history is controlled by VM-006.
- **Future modules VM-007 to VM-010:** May consume the shared directory, identity, authorization and history foundations according to their approved specifications.

All modules must preserve stable staff, vendor and project identifiers. Modules must not duplicate these master records.

## 13. Out of scope

- Vendor or client accounts and external login.
- Self-registration.
- OTP on every normal sign-in.
- SMS-based passwordless sign-in.
- New roles beyond Administrator, Office Team and Accountant.
- Mandatory project-lead field or mandatory project assignment.
- POC setup wizard.
- Profile-picture cropping, filters or image editing.
- Vendor purchase orders, vendor invoices and vendor payments in the pilot (future module VM-007).
- Vendor quotation comparison and selection in the pilot (future module VM-008).
- GST calculation, filing and tax-compliance workflows (future module VM-009).
- New cross-project analytics beyond existing pilot operational summaries (future module VM-010).
- Any feature that changes financial rules owned by VM-006.

## 14. Approved decisions and implementation assumptions

### 14.1 Approved Product Owner decisions

| Decision | Approved requirement |
|---|---|
| Invitation identifier | Email or mobile; either is sufficient |
| OTP delivery | Automatic email or SMS according to invitation method |
| Invitation expiry | 7 days |
| OTP expiry | 5 minutes |
| Incorrect OTP attempts | Maximum 3 per OTP |
| OTP resend cooldown | 2 minutes |
| OTP resends | Maximum 3 per invitation, excluding initial OTP |
| Resend exhaustion | Only Administrator can issue a fresh invitation |
| Normal sign-in | Verified email or mobile plus password |
| OTP at every login | Not required |
| Profile fields | Picture, name, email and phone |
| Required contact | At least one verified email or phone |
| Contact changes | OTP verification required |
| Profile picture | Simple upload with default person/avatar |
| Own password change | Current password required |
| Forgot password | OTP-based recovery using the same OTP rules |
| Administrator reset | Administrator may reset another staff member's password |
| Session duration | Up to 7 days |
| Password reset | Invalidate all existing sessions |

These decisions are approved requirements and MUST NOT be treated as open questions.

### 14.2 Implementation assumptions

- Use the existing email/SMS integration if suitable; otherwise select and configure an appropriate delivery provider during implementation planning.
- Existing staff accounts must be retained. How existing staff establish a verified login contact and move to the verified-contact model without being locked out is decided by the Product Owner in Section 15.1, not by the implementation plan.
- Existing rate limits (10 failed attempts per identifier/address per 15 minutes and 50 per address per 15 minutes) remain baseline engineering defaults and may be tuned through security review without weakening generic responses.
- Choose a simple, secure profile-picture format and size policy consistent with existing upload infrastructure.
- Normalize email and phone values consistently.
- Use common, secure technical defaults where the Product Owner has not specified a different behaviour.

### 14.3 PRD alignment

This approved specification introduces Administrator-issued OTP invitations, verified-contact changes and OTP password recovery.

PRD v1.1, approved on 2026-11-30 (decisions log SET-15), reflects these requirements in sections 5.1, 5.9, 9.1 and FR-13.

## 15. Preservation and migration constraints

1. Rebaselining specifications does not authorize replacing the existing application or discarding merged Features 001–006.
2. Existing staff, vendor, project, link, document, financial and history data must be preserved.
3. Schema changes for invitations, verified contacts, profile pictures or sessions must be data-preserving.
4. No destructive database reset, data wipe, financial-history rewrite or deletion of retained records is permitted without explicit Product Owner approval.
5. Existing regression tests must be retained and updated only where assertions are directly superseded by approved requirements.
6. Implementation must use approved feature branches and the repository's review process.
7. No unreviewed direct changes to protected `main` are permitted.
8. Existing application functionality must not be removed merely because it is not described in this new specification.

### 15.1 Approved existing staff transition decisions

Approved by the Product Owner on 2026-11-30 (audit finding AUD-15; decisions log SET-14). They govern how staff accounts that exist before this module is delivered move to the invitation and verified-contact model. Existing staff are migrated, not invited: Sections 3.1 and 6.1 apply only to new staff. Only the three existing roles apply.

**Terminology:** the existing data model has no archived state for staff. An "archived or inactive" staff account below is a revoked account (VM-001-FR-037), and "formally restored" means restoration under VM-001-FR-038.

1. **AUD-15.1 — Preserve existing accounts:** every existing staff account MUST be preserved, including its account ID, role and existing relationships. No existing account may be deleted, recreated or merged during migration. Existing project and vendor relationships and audit history MUST be preserved. Existing accounts MUST NOT be sent new invitations.
2. **AUD-15.2 — Existing passwords and first sign-in:** existing passwords MUST be preserved. Existing staff continue to sign in with their current email and password. No password reset may be forced solely because of the upgrade. After the first successful sign-in following the upgrade, the staff member MUST verify at least one contact method by OTP before reaching the normal application. After verification, sign-in follows VM-001-FR-011: verified email or verified mobile plus password.
3. **AUD-15.3 — Existing email addresses:** every existing email address MUST be treated as unverified until its owner completes OTP verification; a stored email is not proof of ownership. The verification OTP MUST be sent to the existing email address. If the address is inaccessible or incorrect, an Administrator may correct the contact details under item 4. A replacement contact MUST be verified before it becomes an active sign-in method.
4. **AUD-15.4 — Staff without access to their existing email:** an Administrator may correct an existing staff member's email or add a mobile number. The staff member MUST complete OTP verification using the new contact before it becomes active. The account ID, role, history and relationships MUST be preserved. Who made the contact change, and when, MUST be recorded (VM-001-FR-041). An Administrator MUST NOT bypass OTP verification or mark a contact as verified.
5. **AUD-15.5 — Duplicate or unusable contact details:** if several existing accounts share an email address or mobile number, the accounts MUST NOT be merged and the contact MUST NOT be assigned arbitrarily; the affected accounts MUST be flagged for Administrator review. A malformed or unusable email MUST be corrected and verified. An account with an unresolved contact conflict MUST NOT gain access through an unverified contact. The original account and its records MUST be preserved while the issue is resolved.
6. **AUD-15.6 — Archived and inactive staff:** existing revoked status MUST be preserved. Revoked accounts MUST NOT receive invitations or verification requests and MUST NOT be reactivated automatically during migration. Their historical records and audit information MUST be preserved under existing permissions and retention rules. If such an account is formally restored later, the normal verified-contact requirements MUST be met before access resumes.
7. **AUD-15.7 — Controlled first deployment:** accounts MUST be migrated without changing their identities or roles. Contact verification MUST be required at the first successful sign-in after the upgrade, with a clear explanation of why it is required, and staff MUST be able to complete it without losing their existing account. Administrators MUST have a list of active accounts awaiting verification or requiring contact correction. Accounts that have not completed verification MUST NOT be silently deleted, disabled or recreated. Transition status MUST stay visible until every active staff account is resolved.

**Contact correction and emergency recovery** (approved by the Product Owner on 2026-11-30; decisions log DEC-24). Both apply during and after migration. They are separate: (b) is a normal Administrator action inside the application; (a) is an exceptional operational procedure outside it.

- **DEC-24(b) — Administrator contact correction (permanent):** Administrator contact correction is a permanent capability, not limited to the migration. An Administrator may correct another staff member's email address or add or change their mobile number. The staff member MUST verify the new contact by OTP before it becomes active; the Administrator MUST NOT mark it verified or bypass OTP. Every correction MUST record who made it and when (VM-001-FR-041). The account ID, role, relationships and history MUST be preserved. Staff keep the ability to update their own contact details under VM-001-FR-027 to FR-030.
- **DEC-24(a) — Emergency recovery for an Administrator who cannot reach their contact:** if another active Administrator is available, that Administrator corrects the affected Administrator's contact details under DEC-24(b). If no other active Administrator is available, a controlled emergency recovery procedure outside normal application sign-in is used, handled by an authorised system owner or deployment custodian. The person's identity MUST be independently verified through that procedure, and nobody may gain access to an Administrator account merely by claiming to own it. The recovery action, who authorised it, who performed it, when and why MUST be recorded. The new contact stays unverified until the affected Administrator completes OTP verification. Nobody may mark a contact verified or bypass OTP. The procedure is an operational safeguard: it adds no application role, permission or sign-in method.

**Emergency recovery procedure** (approved by the Product Owner on 2026-11-30; decisions log DEC-25). It applies only under DEC-24(a), when no other active Administrator is available, and stays outside normal application sign-in and permissions. Three parts are kept separate: the custodian approves; an authorised deployment operator performs any technical action; the affected Administrator then completes OTP verification in the application.

- **DEC-25.1 — Authorised recovery custodian:** ICON's company owner or a Director formally designates the emergency recovery custodian, and ICON may designate a primary and a backup custodian. The designation MUST be recorded in the operations guide. The custodian is not a VM System role and receives no application access through the designation.
- **DEC-25.2 — Independent identity verification:** before recovery, both are required: (1) the custodian verifies the person's identity in person or through controlled live video verification; and (2) a second authorised ICON representative confirms that the person is the legitimate holder of the Administrator account. The verification method and outcome MUST be recorded. Unnecessary copies of identity documents MUST NOT be kept.
- **DEC-25.3 — Emergency Account Recovery Register:** every recovery MUST be recorded in a restricted ICON Emergency Account Recovery Register, kept separate from ordinary application records, with: the affected account and staff member; the reason; the identity verification method and outcome; the authorising and performing persons; date and time; the actions taken, including any contact correction or password reset; and confirmation that OTP verification was then completed. Access to the register MUST be restricted to authorised company management.
- **DEC-25.4 — Administrator who has also lost their password:** the procedure also covers an Administrator who cannot reach their registered contact and has forgotten their password. The custodian verifies identity and approves the recovery. An authorised deployment operator performs a controlled password reset outside normal application sign-in. The Administrator receives a temporary recovery credential through a secure channel and MUST change it at the next sign-in. The new or corrected contact MUST still pass OTP verification. All existing sessions MUST be invalidated, as for any password reset (VM-001-FR-016, FR-021). The recovery MUST be recorded in the register. The custodian MUST NOT sign in as the Administrator, verify contacts manually or bypass OTP.

**Operational details** (approved by the Product Owner on 2026-11-30; decisions log DEC-26):

- **DEC-26.1 — Deployment operator:** ICON's company owner or a Director formally designates the deployment operator, who may be an authorised internal technical person or an external technical service provider. The designation and responsibilities MUST be recorded in the operations guide. The operator MUST be someone other than the affected Administrator, performs only approved technical recovery actions, and cannot authorise a recovery.
- **DEC-26.2 — Delivering the temporary password:** a temporary recovery credential MAY be delivered only in person or through a trusted encrypted secret-sharing service with short expiry and one-time access. It MUST NOT be sent to an unverified email address or through ordinary chat messages. It MUST be changed at the next sign-in, and all existing sessions MUST be invalidated (VM-001-FR-072).
- **DEC-26.3 — Second authorised ICON representative:** the second identity confirmer under DEC-25.2 MUST be another ICON company owner or Director, or a senior ICON representative authorised in writing by a company owner or Director. That person MUST be independent of both the affected Administrator and the custodian; one person MUST NOT give both identity confirmations.
- **DEC-26.4 — Register retention:** each Emergency Account Recovery Register record MUST be kept for at least three years from the recovery date, and longer where applicable law, company policy or an ongoing dispute requires. No record may be destroyed while a retention obligation or legal hold applies. Access stays restricted to authorised company management.
- **DEC-26.5 — Application history and the register:** both records are required, for different purposes. The application's history (VM-001-FR-041) MUST record that an emergency password reset occurred, with the affected account, actor, timestamp and reason. The register keeps the detailed identity-verification and authorisation evidence. The temporary password, OTP values and sensitive identity documents MUST NOT appear in application history (VM-001-FR-068).

**DEC-27 — History actor for an emergency password reset** (approved by the Product Owner on 2026-11-30; decisions log DEC-27): the application-history entry required by DEC-26.5 MUST use a dedicated system actor named **ICON Emergency Recovery**, and MUST record:

- **Actor:** ICON Emergency Recovery
- **Action:** Emergency password reset
- **Affected account:** the Administrator's account
- **Authorised by:** the recovery custodian who approved the recovery (DEC-25.4)
- **Reason and timestamp**

**SET-20 — Emergency contact correction** (approved by the Product Owner on 2026-12-01): the same system actor MUST also be used when an Administrator's contact is corrected through the emergency procedure (DEC-24(a)). That application-history entry MUST record:

- **Actor:** ICON Emergency Recovery
- **Action:** Emergency contact correction
- **Affected account:** the Administrator's account
- **Authorised by:** the recovery custodian who approved the recovery
- **Reason and timestamp**

The corrected contact stays unverified until the Administrator completes OTP verification (DEC-24(a)).

The Emergency Account Recovery Register stays mandatory for both events and keeps the actual deployment operator's identity, the custodian's approval and the identity-verification evidence, including the second representative's confirmation (DEC-25.2, DEC-25.3). The two records keep their separate purposes.

**History-model requirement for future implementation (no schema or code change now):** every history entry currently needs a staff account as its actor, and history cannot name a staff account as its target (DEC-20). The history model MUST therefore be extended so that:

- the ICON Emergency Recovery system actor can be recorded for these two emergency recovery events only: an emergency password reset (DEC-27) and an emergency contact correction (SET-20);
- the affected Administrator's account can be recorded as the entry's target;
- no staff account or application role is created for the operator;
- the event is never attributed to the affected Administrator or to any staff member who did not perform it;
- every other history event keeps normal staff-actor attribution.

**Data model notes (facts, not decisions):** staff email is currently required, unique and stored in lower case, so two accounts cannot share an email today. Phone is optional, not unique and not normalised, so shared or malformed phone numbers may exist (item 5). No verified-contact, invitation, OTP or profile-picture data exists yet. Staff have a revoked state but no archived state. Sessions can remain valid for up to 7 days, so an account that is not yet verified but still has a session open from before the upgrade must also be held at verification under item 2. No state exists yet that forces a password change at the next sign-in; VM-001-FR-072 now requires one.

## 16. Definition of done

VM-001 is complete for the pilot when:

- All requirements in Sections 6.1–6.8 are implemented and tested.
- Invitation, OTP, sign-in, password, session and profile flows pass their acceptance scenarios.
- All three roles have the correct server-enforced permissions.
- Existing staff and business data remain intact.
- Vendor and project directory behaviour remains functional.
- Global search and shared history remain functional.
- Lint, typecheck, build and automated test suites pass.
- Desktop and mobile layouts are verified through VM-005 against the approved visual references.
- No destructive database operation or unapproved financial-history change has been introduced.
- The implementation has passed the project's normal review and delivery gates.

## 17. Product Owner approval and change control

**Approval status:** APPROVED — PRODUCT OWNER  
**Approved scope:** The complete product requirements in this specification, including the invitation, OTP, authentication, password recovery, profile, contact verification, directory, search and history requirements.

The Product Owner is the final authority for material product behaviour and scope.

The development team may make routine technical decisions using sensible industry-standard defaults, provided these do not alter approved product behaviour, permissions, security expectations, financial rules or data integrity.

Any proposed material change to these requirements must be presented to the Product Owner with its reason and impact before implementation.

Approval of this specification establishes the product-requirements baseline. It does not independently authorize destructive database operations, unreviewed repository changes or immediate production deployment.

---
