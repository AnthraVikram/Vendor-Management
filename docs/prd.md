# Product Requirements Document (PRD)
## Vendor Management System (VM System)

| Document field | Value |
|---|---|
| Product | Vendor Management System (VM System) |
| Company / client | ICON Design Consultants |
| Version | 1.3 – Rebaseline, reconciled with the specification baseline (2026-11-30); section 12 amended for the approved browser test tool (amendment C, 2026-11-30, version 1.2); FR-14 and sections 9.1 and 10.1 amended for emergency contact correction (SET-20, 2026-12-01, version 1.3) |
| Status | Approved by the Product Owner on 2026-11-30 (decisions log SET-15); amendment C approved on 2026-11-30 (SET-16); SET-20 amendment approved on 2026-12-01. Remaining open items are listed in Appendix C |
| Detailed requirements | Ten module specifications in `specs/baseline/` (VM-001 to VM-010) and the decisions log `specs/baseline/decisions.md` |
| Product type | Internal web application |
| Primary users | ICON staff |
| Reference design | Approved POC screenshots in `docs/images/` |
| Delivery approach | Preserve the existing application, improve it, then pilot with sample data |

---

## 1. Product overview

The Vendor Management System (VM System) is an internal web application for ICON Design Consultants. It brings vendor information, project coordination, timelines, documents, and client-side financial records into one place.

ICON currently relies on a combination of spreadsheets, phone calls, WhatsApp and separate records to coordinate vendors and projects. The VM System is intended to make important information easier to find, keep project work visible, support consistent records and help the team understand what needs attention.

The product already has a working foundation. Features 001–006 have been merged into the `main` branch. This rebaseline does not call for replacing that application or rebuilding its functionality from scratch. It establishes a fresh, consolidated requirements baseline for improving and extending the existing system.

The immediate objective is to make the application manageable, reliable, visually coherent and easy for ICON staff to use, then deploy an isolated pilot using sample data. Feedback from that pilot will inform subsequent priorities.

## 2. Business context and problem statement

The firm faces recurring challenges:

- Vendor information, contacts, services, rates and history can be scattered across different sources.
- Coordinating multiple agencies and sequencing their work is difficult.
- Vendors may miss deadlines or provide progress updates inconsistently.
- Project delays and coordination issues need to be visible and traceable.
- Vendor manpower and availability can be difficult to assess.
- Project documents and records need a consistent place.
- Client advances, quotations, purchase orders, receipts and outstanding balances need reliable tracking.
- Staff need to understand project status and outstanding actions without navigating unnecessarily complicated screens.

The VM System should reduce information fragmentation, make everyday workflows easier and provide a dependable record of important activity.

## 3. Product goals

### 3.1 Immediate goals

1. Preserve and stabilize the functionality already implemented in Features 001–006.
2. Improve the usability and visual consistency of the existing application.
3. Make navigation, page hierarchy, spacing, alignment, forms, tables and feedback clearer.
4. Make common vendor, project, timeline, document and finance workflows straightforward for ICON staff.
5. Provide useful project status, deadlines, delays, activity and financial visibility.
6. Make the application practical on desktop and phone-sized screens.
7. Add light, meaningful gamification only where it helps users understand progress or complete work.
8. Prepare and validate an isolated pilot environment using sample data.

### 3.2 Longer-term goals

The broader ICON end-to-end workflow is a source of product direction. It includes project setup, work packages, milestones, client billing schedules, bills of quantities (BOQs; the POC calls them bills of materials), vendor quotation intake and comparison, vendor selection, site updates, alerts, vendor bills and payments, Tally export, client progress reporting and project handover.

These ideas are not all approved for the initial pilot. Each capability must be prioritized, clarified and specified before implementation.

## 4. Users, access and roles

### 4.1 Intended users

The VM System is an internal application for ICON staff. The initial pilot is not a vendor portal or a client portal.

Vendors do not receive user accounts in the agreed initial direction. ICON staff manage vendor records and handle any vendor-provided information on the vendor's behalf.

Clients do not receive system accounts in the agreed initial direction. A controlled client progress-report sharing capability may be considered as a separate external-facing feature, subject to an approved security design and acceptance criteria. It must not expose financial information or vendor names.

### 4.2 Existing system roles

Retain the three existing application roles:

- **Administrator**
- **Office Team**
- **Accountant**

Do not introduce separate CEO, Project Lead or Site Supervisor system roles as part of this rebaseline. ICON is a small team whose responsibilities overlap. The product must not assume that each person performs only one business function.

Do not require every project to have a designated project lead. Project-level responsibility assignments may be considered later if they solve a demonstrated usability or accountability problem, but they are not a prerequisite for the pilot.

The existing backend permission rules remain authoritative until a separately reviewed and approved change is specified. The approved module specifications VM-001 to VM-006 are such specified changes where they alter a permission, for example Administrator contact correction (VM-001). UI redesign must not weaken or bypass authorization.

### 4.3 Access lifecycle

Staff access must remain revocable. Role and permission changes must be enforced by the backend, not only by hiding controls in the interface.

## 5. Existing functionality to preserve

The following capabilities are part of the existing application baseline and must be preserved unless a specific change is documented, justified and approved.

### 5.1 Authentication and staff administration

- Staff sign-in and sign-out.
- Session and current-user handling.
- Password and account-management functions currently implemented.
- Administrator management of staff accounts and roles.
- Existing safeguards, including protection against removing the last active administrator.

The exact authentication method and current implementation must be documented from the codebase. Do not replace it based solely on an unimplemented POC screen.

The Product Owner has approved the following changes to authentication and staff administration in VM-001, and they replace the earlier password-only approach for the pilot:

- New staff join only by Administrator invitation, using an email address or a mobile number, with a one-time code (OTP) delivered automatically by email or SMS, then set their own password. Self-registration is not available.
- Normal sign-in uses a verified email address or verified mobile number with a password. OTP is not required at every sign-in, and SMS passwordless sign-in is not offered.
- Forgotten passwords are recovered by OTP. Changing one's own password requires the current password. A password reset ends all existing sessions.
- Each staff member has a profile with name, optional email, optional phone and optional picture, and must always keep at least one verified contact. New or changed contacts are verified by OTP.
- An Administrator may correct another staff member's email or mobile number; the new contact becomes active only after that staff member verifies it by OTP. Nobody may mark a contact as verified or bypass OTP (DEC-24).
- Existing staff accounts are migrated, not re-invited (section 5.9).
- When no other Administrator can help an Administrator who has lost access, a controlled emergency recovery procedure outside the application applies (section 9.1).

### 5.2 Vendor directory

- Create, view, update, search, filter, archive and restore vendor records.
- Maintain vendor contact details, categories, locations, services, materials, rates, manpower information, GST details, ratings and notes, as currently supported.
- View vendor project associations and relevant history.
- Import vendor records from supported spreadsheets using the existing validation, preview, duplicate-detection and confirmation workflow.

### 5.3 Projects and project workspace

- Create, view, update, archive and restore projects.
- Maintain project status and see project progress, which is calculated from task status (section 5.4).
- Associate vendors with projects and project sections.
- Maintain project sections and assignments using the existing behaviour.
- Preserve project documents, timelines, schedules, financial areas and history currently available in the project workspace.

### 5.4 Timelines, progress and coordination

The Product Owner has approved a milestone and task model in VM-002 that replaces the earlier milestone and activity timeline items:

- Projects have milestones, tasks grouped under milestones, and standalone tasks. A project opens to a Kanban board with the columns Not Started, In Progress and Done; a list/timeline view remains available.
- Only milestones have target dates. Tasks have no individual dates or deadlines, and only milestones can be overdue. Task-level overdue and missing-update indicators are not used.
- Milestone status and progress, and overall project progress, are calculated from task status. They are not entered by hand.
- Vendor responsibility is assigned at milestone level, and a milestone may have several vendors. Tasks are not assigned to vendors directly.
- Every task status change, delay and coordination issue is a permanent record. Delays and coordination issues may be recorded against a project, milestone or task.
- Preserve date and responsibility change history.
- Vendor work schedules, overlap flagging and pricing (a fixed price or a costing sheet) are kept, now at milestone level.
- Existing timeline data is migrated as approved (section 5.9).

### 5.5 Documents and history

- Attach documents to the supported vendor or project records.
- Preserve existing document access and archive behaviour. Retention follows section 9.6.
- Maintain history and audit information for important actions.
- Do not introduce permanent deletion paths for records that currently use archive, reversal or append-only correction patterns without explicit approval.

### 5.6 Client financial management

Preserve the existing client-side financial functionality, including:

- Client quotations and numbered revisions.
- Quotation review and status history.
- Client approval associated with the exact approved quotation revision.
- Client purchase orders and their decisions.
- Client advances and subsequent receipts.
- Receipt review, verification, rejection and reversal behaviour.
- Outstanding client balance calculations.
- Financial attachments and their history.
- Existing role-based review controls and append-only correction patterns.

Client financial records must remain distinct from vendor quotations, vendor bills, vendor payments and task pricing. Similar terminology must not be treated as evidence that two records represent the same business process.

### 5.7 Dashboard and search

Preserve existing dashboard summaries, project attention indicators, deadlines, progress, the recent-changes feed and search capabilities. Improvements may be made to presentation and information hierarchy without changing the underlying meaning of metrics unless separately approved.

The existing operational dashboard and summaries belong to VM-004. As approved there, dashboard deadlines are milestone target dates, overdue means overdue milestones, progress is the task-based figure from VM-002, archived items are excluded from progress and dashboard counts, and the Missing update list is removed. New cross-project analytics belong to the deferred VM-010 and must not replace, duplicate or redefine VM-004 figures.

### 5.8 Data safety and operational safeguards

Preserve database integrity safeguards, test-database protections, migration discipline, file-storage behaviour, auditability and backup requirements. Do not run destructive database commands against development or pilot data.

### 5.9 Approved transitions of existing data

Where an approved change alters how existing records work, the existing data is moved by these Product Owner decisions. The original source records, their history and their attribution are preserved: none is deleted, merged or rewritten, and existing staff accounts are not recreated. Where the new models need them, new milestone and task records are created from the originals through the approved migration mapping below. Nothing is guessed: unclear cases are preserved and flagged for manual reconciliation.

- **Existing timeline items** (VM-002 section 16.1; decisions SET-13 and DEC-23):
  - Each vendor-assigned activity becomes a task in a new milestone that has the activity's name and takes over its vendor responsibility. The activity's old deadline becomes that milestone's target date.
  - Other activities become standalone tasks; their old deadlines are kept only as history.
  - An existing milestone's old deadline becomes its target date.
  - Statuses map directly.
  - Schedules are linked to milestones only on a reliable match.
  - Archived items stay archived historical records.
  - Existing progress and audit history is kept exactly as it is.
- **Existing staff accounts** (VM-001 section 15.1; decision SET-14):
  - Accounts, roles, passwords and relationships are kept. Existing staff are not re-invited and are not forced to reset their password.
  - After their first sign-in following the upgrade, they must verify a contact by OTP before using the application.
  - Administrators see which active accounts still need verification or correction.
  - Revoked accounts stay revoked.

## 6. Pilot scope

The pilot is intended to validate a usable version of the existing VM System with ICON staff before real project data is introduced.

### 6.1 Included in the pilot

- Existing Features 001–006 functionality, subject to verification and testing.
- The approved pilot module specifications VM-001 to VM-006, including their approved improvements: OTP-based invitations, contact verification and password recovery (VM-001); the milestone and task Kanban model (VM-002); and the approved transitions of existing data (section 5.9).
- High-impact usability and visual improvements to existing pages.
- Consistent navigation, typography, spacing, alignment, controls and page layouts.
- Clear loading, empty, success, validation and error feedback.
- Responsive layouts for the devices ICON staff use.
- A restrained set of progress and completion cues where they help users.
- Safe sample data in an isolated pilot environment.
- A documented pilot test plan, backup and restore procedure, and feedback process.

### 6.2 Not automatically included in the pilot

The following ideas appear in the broader ICON workflow or POC references but require separate prioritization and specification before implementation:

- Client billing schedules and instalment planning.
- Project-level BOQs (bills of materials in the POC) and item libraries.
- Vendor quote requests, quote templates and quote intake.
- Vendor quotation comparison, ranking and selection records.
- Project budgets and cost-versus-plan calculations.
- Vendor bills, vendor payments and payment allocation.
- Tally ledger mapping and export.
- Automated email, SMS or WhatsApp delivery. Exception: the email and SMS delivery of one-time codes for staff invitations, contact verification and password recovery approved in VM-001 is part of the pilot. No other automated message, reminder, notification or WhatsApp delivery is included.
- Scheduled digests and notifications.
- Public or token-based client report links.
- Offline site operation.
- New user roles or mandatory project ownership assignments.

This list does not prohibit these capabilities from being built later. It prevents a visual reference or long-term workflow proposal from being mistaken for an approved pilot requirement.

### 6.3 Deferred modules

Four module specifications define the boundaries of future work. They are not part of the pilot and are not implementation-ready:

| Module | Covers | Status |
|---|---|---|
| VM-007 Vendor Financial Management | Vendor purchase orders, amendments, payments and balances; vendor bills are not recorded | Deferred; draft with owner decisions |
| VM-008 BOQ Management & Comparison | BOQs, vendor quotations, comparison, selection and handoff to a vendor purchase order | Deferred; specification approved, not implementation-ready |
| VM-009 GST & Financial Compliance | Tax rules, GST breakdowns and compliance reports, kept separate from the original financial records | Deferred; draft with owner decisions; needs accountant input |
| VM-010 Unified Dashboard & Cross-Project Analytics | New cross-project analytics beyond the VM-004 summaries | Deferred; draft with owner decisions |

Before any of them is planned, the PRD needs functional requirements covering it. Proposed FR-18 to FR-21 exist in `specs/baseline/prd-amendments-proposed.md` but are not adopted (Appendix C). A deferred specification does not make its functionality part of the pilot.

## 7. UI/UX and visual design requirements

### 7.1 Design objective

The interface should feel modern, calm, professional and easy to navigate. It should reduce cognitive load and make important information easy to scan. It should not feel like a collection of disconnected data-entry forms.

### 7.2 POC screenshot references

The following screenshots are stored in `docs/images/` and form the supplied desktop POC reference set:

| Screenshot file | Reference screen |
|---|---|
| `Screenshot 2026-11-19 122618.png` | Sign in |
| `Screenshot 2026-11-19 122654.png` | First-time setup – Invite your team |
| `Screenshot 2026-11-19 122724.png` | Dashboard |
| `Screenshot 2026-11-19 122809.png` | Projects list |
| `Screenshot 2026-11-19 122900.png` | New project |
| `Screenshot 2026-11-19 123028.png` | Project detail – Timeline |
| `Screenshot 2026-11-19 123103.png` | Bill of Materials – Modular kitchen |
| `Screenshot 2026-11-19 123224.png` | Client progress report preview |

The screenshots show a shared visual direction:

- Near-black navigation and prominent header surfaces.
- Yellow accent for active navigation, highlights, progress and selected actions.
- Warm off-white page backgrounds.
- White cards with subtle grey borders and restrained rounding.
- Bold, clear headings and readable body text.
- Clear status pills and restrained use of warning colours.
- Strong information hierarchy, aligned tables and concise action controls.

### 7.3 Screenshot interpretation and conflict rule

The screenshots are visual references, not blanket approval of every feature or workflow depicted in them.

Some screens depict ideas that are not part of the agreed pilot direction, including additional role names, project leads, BOMs, quote workflows, Tally, vendor-payment summaries and client-report sharing. These elements must not be implemented solely because they appear in a screenshot.

For each referenced screen:

1. Reproduce the approved visual structure, hierarchy, spacing, colour treatment and component styling as closely as practical.
2. Preserve existing VM System functionality and permissions.
3. Where a screenshot depicts an unapproved capability, use only the applicable visual treatment for an approved feature; do not invent or implement the unapproved capability.
4. Document any necessary deviation from a screenshot and obtain approval where it changes the intended design.
5. Do not fabricate data or actions to make a screen look like the screenshot.

The current screenshot set is desktop-only and does not cover every existing page or state. Additional references or explicit design decisions will be needed for missing pages and mobile layouts.

### 7.4 Interaction and usability

- Common actions should be easy to discover.
- Forms should be logically grouped and avoid unnecessary fields or steps.
- Validation messages should identify the problem and how to correct it.
- Actions that change important or irreversible records should communicate their consequences.
- Success, failure and loading states should be clear.
- Tables should support readable scanning, sensible alignment and useful filtering where appropriate.
- Empty states should explain what the user can do next.
- Navigation should remain consistent across pages.
- Responsive layouts must preserve access to essential information and actions on smaller screens.

### 7.5 Light gamification

Gamification should be subtle, useful and appropriate for a professional workplace. Potential patterns include:

- Clear project and task progress indicators.
- Completion feedback after meaningful actions.
- Visual cues for milestones achieved.
- Positive reinforcement for keeping project information up to date.

Avoid distracting leaderboards, competitive scoring, punitive streaks or mechanics that encourage users to enter low-quality updates merely to earn rewards. Gamification must not alter business records or permissions.

## 8. Functional requirements

The following requirements describe the current product baseline and pilot direction. Existing requirements should be mapped to the relevant implemented modules and verified during rebaseline.

- **FR-01 – Vendor management:** Authorized staff can create, view, update, search, filter, archive and restore vendor records.
- **FR-02 – Vendor information:** Vendor records support the contact, category, location, service, material, rate, manpower, GST, rating and note information currently implemented.
- **FR-03 – Project management:** Authorized staff can create, view, update, archive and restore projects.
- **FR-04 – Vendor-project relationships:** A vendor can be associated with multiple projects without duplicating the vendor record.
- **FR-05 – Project sections and assignments:** Staff can manage project sections and vendor assignments using the existing supported rules.
- **FR-06 – Timeline management:** Staff can manage milestones and tasks: milestones with optional target dates and milestone-level vendor responsibility; tasks without individual dates, moved between Not Started, In Progress and Done on a Kanban board, with every change recorded. Milestone and project progress are calculated from task status. (Amended 2026-11-30 from "milestones and activities with planned dates, deadlines, responsibility information and progress updates" to match VM-002.)
- **FR-07 – Delay and coordination tracking:** Staff can record delays and coordination issues against a project, milestone or task, and review upcoming and overdue milestones. (Amended 2026-11-30 from "review upcoming or overdue work" to match VM-002 and VM-004.)
- **FR-08 – Work scheduling and pricing:** Preserve vendor work scheduling, overlap flagging and pricing, now held at milestone level as a fixed price or a costing sheet per vendor schedule. Pricing is not a purchase order or payment. (Amended 2026-11-30; formerly "Work scheduling and task pricing", to match VM-002.)
- **FR-09 – Vendor import:** Staff can upload supported spreadsheets, preview records, review validation errors and duplicates, and confirm or cancel an import.
- **FR-10 – Document management:** Staff can associate supported documents with vendors and projects and use the existing access and archive behaviour.
- **FR-11 – Client advances:** Authorized staff can record and review client advances against projects under the existing permission rules.
- **FR-12 – Client financial management:** Preserve the quotation, revision, approval, purchase-order, receipt, review, reversal, balance and attachment behaviour implemented in Feature 006.
- **FR-13 – Access control:** The system enforces the existing three-role permission model on the backend and allows authorized administrators to manage staff access. Staff join by Administrator invitation and sign in with a verified email or mobile number and password; contacts are verified, and forgotten passwords recovered, by OTP, as approved in VM-001. (Amended 2026-11-30 to cover the approved VM-001 authentication model.)
- **FR-14 – Audit history:** Important changes remain attributable to the user and time, using the existing audit and history mechanisms. The only exceptions are two emergency recovery events, an emergency password reset (DEC-27) and an emergency Administrator contact correction (SET-20). Each is recorded under the system actor "ICON Emergency Recovery" with the affected account, the action, the recovery custodian as the authorising person, the reason and the timestamp. An emergency contact correction stays unverified until the Administrator completes OTP verification. The Emergency Account Recovery Register remains mandatory for both. Every other event keeps normal staff attribution. (Amended 2026-11-30 for DEC-27; amended 2026-12-01 for SET-20.)
- **FR-15 – Dashboard and search:** Staff can review existing project attention information, milestone target dates and overdue milestones, progress, the recent-changes feed and supported search results. These existing summaries belong to VM-004; new cross-project analytics are deferred (section 6.3). (Amended 2026-11-30 from "deadlines" and "activity" to match VM-004.)
- **FR-16 – Usability and visual consistency:** The application follows the approved design direction and provides consistent navigation, layouts, feedback and responsive behaviour.
- **FR-17 – Pilot safety:** The pilot uses an isolated environment and sample data, with verified backup, restore and configuration procedures before use.

Any new requirement that changes business rules, permissions, financial calculations or data retention must be specified and approved separately.

FR-01 to FR-17 cover the pilot modules VM-001 to VM-006. The deferred modules VM-007 to VM-010 have no functional requirement here yet; proposed FR-18 to FR-21 are not adopted (section 6.3, Appendix C).

## 9. Non-functional requirements

### 9.1 Security and privacy

- Protected application functions require authenticated staff sessions.
- Authorization is enforced by backend controls.
- Financial visibility follows the existing approved permission rules.
- Private documents must not be exposed through unrestricted public links.
- Staff access must be revocable.
- Staff contacts are used for sign-in and recovery only after OTP verification. Nobody, including an Administrator, may mark a contact as verified or bypass OTP (VM-001, DEC-24).
- Emergency Administrator recovery (VM-001 section 15.1; DEC-24 to DEC-27) applies only when no other active Administrator can correct the affected Administrator's contact. It is an operational safeguard outside the application and adds no role, permission or sign-in method:
  - A recovery custodian designated by ICON's company owner or a Director approves the recovery, after verifying identity in person or by controlled live video. A second, independent authorised ICON representative confirms the identity.
  - A designated deployment operator performs only the approved technical action. Where the password is also lost, the operator issues a temporary password, delivered in person or by a one-time encrypted secret-sharing service. The temporary password must be changed at the next sign-in, and all sessions end.
  - The new contact still needs OTP verification.
  - The application's history records the emergency password reset or emergency contact correction under the system actor "ICON Emergency Recovery" (DEC-27, SET-20; FR-14). A restricted ICON Emergency Account Recovery Register keeps the identity and authorisation evidence. Each register record is kept for at least three years from the recovery date, and longer where applicable law, company policy or an ongoing dispute requires. No record may be destroyed while a retention obligation or legal hold applies (DEC-26.4).
- Any future external report-sharing feature requires a separate threat and security review, server-side data redaction, expiry and revocation rules, and explicit approval.

### 9.2 Data integrity

- Records use unique identifiers and consistent relationships.
- Financial amounts use appropriate decimal/money handling.
- Client-side money remains separate from vendor-side money.
- Important financial and historical records are not silently overwritten or deleted.
- Corrections use the existing reversal, supersession or append-only patterns where applicable.
- Database changes are managed through reviewed migrations.

### 9.3 Reliability and recovery

- Invalid input produces clear errors.
- Import failures are reported in a way staff can understand.
- Backup and recovery procedures are documented and tested before pilot use.
- File storage and database backups are treated as related operational responsibilities.
- The pilot environment is isolated from production and development data.

### 9.4 Usability and accessibility

- The application supports desktop and phone-sized layouts.
- Text, controls and status indicators are readable and consistent.
- Keyboard focus and interactive states are visible.
- Colour is not the only means of communicating status.
- Forms and tables support clear labels, understandable validation and predictable interaction.

### 9.5 Maintainability and testing

- Important business rules have automated tests.
- Existing tests and database safety guards are preserved.
- Linting, type checking, tests and production builds are run as appropriate for each change.
- Visual changes are checked against the POC references at matching viewport sizes where references exist.
- Screenshots and visual review do not replace functional, permission or data-integrity tests.

### 9.6 Document and record retention

- Ordinary project documents must be retained for at least 3 years after project closure.
- Financial records must be retained for the longer period required by applicable law and accounting policy.
- Legal documents must be retained for the longer period required by applicable law, contractual obligations, or ongoing disputes.
- Records must not be permanently deleted while a retention obligation applies.

As approved in VM-003 and decision SET-06:

- The ordinary-document period starts on the date a project is formally marked Completed. Reopening the project stops it, and it starts again on the next completion. Without a known completion date it has not started.
- Documents attached only to a vendor are kept for as long as the vendor record exists.
- Until document classification rules are defined, every document is kept.
- The system offers no deletion, purge or automated clean-up of documents or financial records.

The end of a retention period does not by itself authorize deletion. Existing archive, financial-history and audit-trail safeguards continue to apply.

## 10. Pilot deployment and acceptance

### 10.1 Pilot approach

The first deployment is a controlled pilot using sample data in an isolated environment. Real ICON project and financial records must not be introduced until the pilot environment, access controls, backup and restore procedures, and acceptance checks have been reviewed and approved.

Future item for the pilot backup and restore procedure: no backup retention policy exists yet (how often backups are taken, how many copies are kept, and when old copies may be deleted). This is separate from the document and record retention policy in section 9.6.

Before pilot deployment, the operations guide must record the emergency Administrator recovery arrangements in section 9.1: the designated recovery custodian and any backup, the designated deployment operator, who may act as the second representative, how temporary passwords are delivered, and the Emergency Account Recovery Register and its retention (DEC-25, DEC-26). It must also describe the matching application-history entries for an emergency password reset and an emergency contact correction: the system actor "ICON Emergency Recovery", the affected account, the action, the recovery custodian as the authorising person, the reason and the timestamp (DEC-26.5, DEC-27, SET-20).

### 10.2 Pilot acceptance criteria

The pilot may be considered ready for ICON staff evaluation when:

1. Existing Features 001–006 have been inventoried and their critical workflows have passing verification.
2. No known critical data-integrity or authorization defect remains open.
3. Core vendor, project, timeline, document, import and client-finance workflows can be completed.
4. The redesigned pages are visually consistent and usable at the agreed desktop and mobile viewports.
5. Screens with POC references have been compared against the corresponding screenshots, with deviations recorded.
6. Important loading, empty, validation, success and error states have been reviewed.
7. Sample data is isolated from development and any production data.
8. Backup and restore procedures have been tested for the pilot environment, including required file storage.
9. The team has a clear way to report issues and feedback.
10. The pilot has a rollback or disablement procedure.

### 10.3 Feedback loop

Feedback from ICON staff should be recorded, grouped by usability issue, defect or new capability, and prioritized before being added to the approved backlog. Feedback does not automatically authorize a change to financial rules, permissions or data structures.

## 11. Future product direction and deferred capabilities

The broader 18-step ICON workflow remains a reference for future product development. Potential future work includes:

- Client billing schedules.
- Project BOQs (bills of materials in the POC) and item libraries.
- Vendor quotation requests, templates, intake and comparison.
- Vendor selection records and project cost planning.
- Vendor bills, payments and reconciliation against selected quotations.
- Tally export and ledger mapping.
- Automated reminders and notification delivery.
- Client progress report generation and controlled sharing.
- Additional project close-out and handover support.
- Offline site workflows.

These capabilities require business clarification, prioritization, security and data-model assessment, and their own specifications. They are not included in the pilot simply because they appear in the 18-step workflow or POC screenshots.

Some of this direction already has deferred boundary specifications: VM-007, VM-008, VM-009 and VM-010 (section 6.3). For example, VM-007 records vendor purchase orders and payments but not vendor bills (DEC-09).

## 12. Technical baseline

The existing application is a monorepo with a React, Vite and TypeScript frontend and an Express, TypeScript and Prisma backend using PostgreSQL. The repository contains existing authentication, authorization, file handling, tests and CI workflows.

The rebaseline should document the actual current architecture from the codebase. It must not replace working technologies or prescribe a new stack merely because an older PRD table listed a different implementation choice.

Technical changes must be justified by an approved requirement, compatibility assessment and implementation plan. Preserve the existing deployment, file-storage and database safety constraints unless a replacement is explicitly approved.

Playwright is the approved browser functional and regression testing tool, for development and CI only (constitution Principle II; decision DEC-19; approved 2026-11-30). It is not a production dependency. Manual visual and accessibility reviews remain required; automated checks supplement them and do not certify WCAG conformance. This adds no product functionality.

## 13. Requirements governance and delivery approach

The product will use a coordinated Spec-Kit workflow.

1. Approve this PRD and resolve material ambiguities.
2. Update and approve the project constitution, including visual-reference fidelity and preservation of existing functionality.
3. Create a fresh, coherent specification set based on the approved PRD and actual application baseline.
4. Clarify requirements and cross-feature dependencies.
5. Produce implementation plans and tasks.
6. Analyze the specification set for consistency before implementation.
7. Implement in small, reviewable increments using protected `main`, feature branches and pull requests.
8. Verify functional behaviour, permissions, data integrity, automated tests and visual fidelity.
9. Prepare and review the isolated pilot deployment.
10. Collect pilot feedback and update the approved backlog.

A fresh specification baseline does not mean discarding the existing application, database, working behaviour or useful implementation. Existing Features 001–006 remain the as-built foundation and must be mapped to the new requirements.

No destructive database operation, migration reset, production-data change or deployment affecting real ICON data may be performed without explicit approval.

---

## Appendix A – POC screenshot inventory

The eight supplied POC screenshots are:

1. `docs/images/Screenshot 2026-11-19 122618.png` – Sign in.
2. `docs/images/Screenshot 2026-11-19 122654.png` – First-time setup, invite your team.
3. `docs/images/Screenshot 2026-11-19 122724.png` – Dashboard.
4. `docs/images/Screenshot 2026-11-19 122809.png` – Projects list.
5. `docs/images/Screenshot 2026-11-19 122900.png` – New project form.
6. `docs/images/Screenshot 2026-11-19 123028.png` – Project detail, Timeline tab.
7. `docs/images/Screenshot 2026-11-19 123103.png` – Bill of Materials, modular kitchen.
8. `docs/images/Screenshot 2026-11-19 123224.png` – Client progress report preview.

The reference set does not include every existing application page, mobile layouts, or all empty, error and validation states. Those areas require additional references or approved design decisions.

## Appendix B – Decisions reflected in this PRD

- ICON is the company/client; the software is called Vendor Management System or VM System.
- The existing three system roles are retained.
- No mandatory project lead or separate CEO, Project Lead or Site Supervisor system roles are introduced.
- The initial system is internal to ICON staff.
- Vendors do not receive accounts in the agreed initial direction.
- Clients do not receive accounts in the agreed initial direction; any controlled report link is a separately specified capability.
- The initial deployment is a pilot with sample data in an isolated environment.
- Existing Features 001–006 are preserved as the foundation.
- UI/UX improvement and light, meaningful gamification are immediate priorities.
- The 18-step workflow is a longer-term direction and is not automatically included in the pilot.
- The product is specified as ten modules: VM-001 to VM-006 form the pilot, and VM-007 to VM-010 are deferred (decisions SET-01, SET-02).
- Authentication uses Administrator invitations, OTP verification of contacts and OTP password recovery, with verified email or mobile plus password for normal sign-in (VM-001).
- Project work uses milestones and tasks on a Kanban board; only milestones have target dates; progress is calculated from task status (VM-002).
- Existing timeline data and existing staff accounts move to the new models under the approved transition rules (SET-13, DEC-23, SET-14).
- Emergency Administrator recovery is an operational procedure outside the application (DEC-24 to DEC-27), with a forced password change after an emergency reset (VM-001-FR-072).
- Client and vendor financial records stay separate, and all client amounts are GST-inclusive totals (VM-006, SET-08).
- Existing summaries stay in VM-004; new cross-project analytics are deferred to VM-010 (DEC-14).

## Appendix C – Reconciliation status and open items

On 2026-11-30 this PRD was reconciled with the approved specifications VM-001 to VM-006, the deferred specifications VM-007 to VM-010 and the decisions log. The changes are: sections 3.2, 4.2, 5.1, 5.3, 5.4, 5.7, 5.9 (new), 6.1, 6.2, 6.3 (new), FR-06, FR-07, FR-08, FR-13, FR-14 and FR-15, the note after FR-17, sections 9.1, 9.6, 10.1 and 11, and these appendices. No functional requirement was added or removed.

The Product Owner approved this PRD on 2026-11-30 (decisions log SET-15). Items 1 and 3 are completed. Item 4 (DEC-18) is decided, option (a), and the documentation-only baseline remains awaiting Product Owner approval. Items 2 and 5 remain open and do not affect that approval. Version 1.2 (2026-11-30) amends only section 12, for item 3 (SET-16). Version 1.3 (2026-12-01) amends only FR-14 and the matching emergency recovery wording in sections 9.1 and 10.1, for SET-20.

1. **Approval of this reconciled PRD** by the Product Owner. Completed: approved on 2026-11-30.
2. **Functional requirements for the deferred modules.** Proposed FR-18 to FR-21 are not adopted. Adoption, or other wording, is needed before VM-007 to VM-010 are planned. It is not needed for the pilot.
3. **Browser test tool (DEC-19).** Completed: Playwright approved for development and CI on 2026-11-30, with the constitution amendment (version 2.2.0, Principle II) and the matching note in section 12. Manual visual and accessibility reviews remain required.
4. **How the specification baseline is committed (DEC-18)**, given the constitution's one-feature-per-pull-request rule. Decided on 2026-12-01, option (a): one separate documentation-only baseline approval before implementation. The baseline is prepared and awaiting Product Owner approval.
5. **Pilot hosting and backup arrangements (DEC-15)**, already noted in section 10.1.

Open decisions inside the deferred modules (DEC-13, DEC-14, DEC-21, DEC-22) and visual decisions (DEC-04, DEC-05) do not block approval of the pilot scope.
