<!--
Sync Impact Report
- Version change: 2.2.1 → 2.3.0 (MINOR: Principle III gains one narrowly defined exception for BOQ unit rates; the two-decimal rule for money is unchanged; no principle removed or redefined)
- Approved amendment (Product Owner, 2026-12-21; SET-52 D6, SET-53 (1), wording approved SET-54 (1)):
  - III. Data Rules: BOQ unit rates are stored to four decimal places; every amount, payment, total and balance stays `DECIMAL(15,2)`; a figure derived from a rate is rounded once, half away from zero, to two places.
  - Matching update: none needed in docs/prd.md ("Financial amounts use appropriate decimal/money handling" already covers it).
  - Process: made through its own constitution-only pull request, as Governance requires; it takes effect when that pull request is merged.

Previous amendment
- Version change: 2.2.0 → 2.2.1 (PATCH: the existing Principle III attribution exception is clarified to cover a second, narrowly defined emergency event; no principle added, removed or redefined)
- Approved amendment (Product Owner, 2026-12-01; SET-20):
  - III. Data Rules: the system actor `ICON Emergency Recovery` may record exactly two events, an emergency password reset (DEC-27) and an emergency Administrator contact correction (SET-20). All other history keeps staff attribution; history stays append-only; financial-history safeguards are unchanged.
  - Matching update: docs/prd.md FR-14 and sections 9.1 and 10.1 (PRD version 1.3).

Previous amendment
- Version change: 2.1.0 → 2.2.0 (MINOR: the approved tool list gains Playwright; no principle removed or redefined)
- Approved amendment C (Product Owner, 2026-11-30; DEC-19):
  - II. Fixed Stack: adds Playwright for development and CI browser functional and regression tests only; never a production dependency.
  - V. Tests and Done: records the approved approach; manual visual and accessibility reviews remain required; automated checks do not certify WCAG conformance.
  - Matching update: docs/prd.md section 12 (PRD version 1.2).

Previous amendment
- Version change: 2.0.0 → 2.1.0 (MINOR: guidance materially expanded; no principle removed)
- Purpose: align with the reconciled PRD and approved specifications VM-001 to VM-010.
- Modified principles:
  - I. Spec Before Code: one feature per pull request now applies to implementation work; a separately approved documentation-baseline pull request is allowed (approach still open, DEC-18); deferred specs without adopted PRD requirements say so.
  - II. Fixed Stack: seed data is loaded by a separate, explicit command; starting the application never resets or reloads data.
  - III. Data Rules: audit columns stay the default, with one documented exception (system actor ICON Emergency Recovery, DEC-27); financial corrections use reversal or supersession, never archiving or deletion; database safeguards are not weakened.
  - V. Tests and Done: the browser tool and the visual and accessibility approach must be approved before VM-005 is implemented (DEC-19 still open).
  - VI. Simplicity: no speculative code or schema for deferred functionality.
  - VIII. Preserve and Improve: approved specifications may replace a workflow; migrations keep originals and create the mapped records (example: VM-002, SET-13).
- Modified sections:
  - Product Boundaries: retention wording matches docs/prd.md section 9.6 and VM-003.
  - Delivery Gates: open questions must be resolved before a spec is planned for implementation; deferred specs may keep open decisions; documentation-baseline pull request allowed when approved.
- Unchanged: IV. Security, VII. Visual Reference and Consistency, Governance rules.
- Follow-up resolved: `npm run dev` (scripts/dev.mjs) no longer loads sample data; sample data is loaded only through the separate, explicit `npm run seed` command, as Principle II requires.
-->

# Vendor Management System Constitution

## Core Principles

### I. Spec Before Code

No application code is written for a feature until that feature has a `spec.md` and a
`plan.md`. For implementation work, one feature occupies one branch and one pull
request. A coordinated documentation-baseline pull request covering several
specifications MAY be used when separately approved. How the baseline is committed is
decided under DEC-18.

A product unknown is marked `NEEDS CLARIFICATION` in the spec and resolved before the
plan is written. An agent MUST NOT choose a default for a product question.

`docs/prd.md` is the canonical source of product requirements. Every spec lists the
PRD functional-requirement IDs it covers. A deferred module whose requirements are not
yet adopted in the PRD says so plainly. No requirement ID is invented.

Rationale: Specs stay traceable to the product requirements, and product decisions
stay with the people who own the product.

### II. Fixed Stack

Application code is TypeScript. The runtime and tools are Node LTS, Express, React,
PostgreSQL 17, Prisma, Vitest, Supertest, Playwright, ESLint, and Prettier.

Playwright is used only in development and CI, for browser functional and regression
tests. It is never a production dependency. Its automated checks supplement the manual
visual and accessibility reviews required by Principle V and do not certify WCAG
conformance.

A new runtime dependency is added only with a one-line reason in `research.md`.

The system is one repository with `api/` and `web/`. One command starts both. Loading
seed data is a separate, explicit command. Starting the application never resets,
overwrites, or silently reloads existing data.

Rationale: A single stack and a single start command keep the internal web app
reproducible, and keeping seeding separate protects existing data. PostgreSQL 17 and
Prisma are the approved database and migration tools.

### III. Data Rules

Every table has `id`, `created_at`, `created_by`, `updated_at`, and `updated_by`. This
is the default. A documented exception is allowed only where an approved specification
needs a different attribution model. The one approved exception covers exactly two
emergency recovery events: history entries for an emergency password reset (DEC-27) and
for an emergency Administrator contact correction (SET-20) are recorded under the system
actor `ICON Emergency Recovery` (VM-001 Section 15.1). No other event may use it. Every
other event keeps normal staff attribution. History stays append-only.

Vendors, projects, documents, and financial records are archived with a flag. Those
records are not hard-deleted.

Money is `DECIMAL(15,2)` in INR. Every monetary amount, payment amount, total and
financial balance has exactly two decimal places. `FLOAT` is forbidden for money.

One exception: a BOQ unit rate, the price per unit that a vendor quotes for a BOQ line
(VM-008), is stored as `DECIMAL(15,4)`, with up to four decimal places. `FLOAT` is
forbidden for unit rates too. A unit rate is never itself an amount, total or balance,
and it is never stored in an amount field. A figure derived from a unit rate is
calculated from the exact stored values and rounded once, to two decimal places, half
away from zero. It is rounded before it is shown, summed or stored. No other value may
use more than two decimal places for money.

Financial records are append-only. A correction is a new reversing entry or an approved
superseding entry, such as a new revision or a superseding attachment, and the original
stays. Archiving or deleting a record is never a financial correction.

Schema changes happen only through Prisma migrations committed to the repository.
Foreign keys are enforced in the database. Existing database safeguards are not
weakened.

Rationale: Audit columns, archive flags, exact decimal money, and database-enforced
relationships keep vendor, project, and financial history recoverable.

### IV. Security

Every API route checks authentication and role on the server. Hiding a control in the
interface does not grant or deny access.

Passwords are hashed with bcrypt. Secrets live in `.env` and are never committed.
`.env.example` is committed.

Documents are served only through an authenticated endpoint. A document has no public
URL.

All input is validated on the server with a schema library, including input the
frontend already checks.

Rationale: The server is the access-control and validation boundary for staff data,
money, and documents.

### V. Tests and Done

Every acceptance scenario in a spec has an automated test, except visual and
accessibility checks covered by the next paragraph. For a business rule, the test is
written first.

The browser testing tool and the approach for visual and accessibility checks are
approved (DEC-19): Playwright, under Principle II. Manual visual and accessibility
reviews remain required and are documented. Automated checks supplement them and do not
certify WCAG conformance.

A task is done when its tests pass and its acceptance scenario is demonstrated.
Compilation alone does not complete a task.

A task whose only deliverable is a change to documentation — specifications, plans,
task lists, contracts, the PRD, or other project records — and that changes no
application code, configuration, or tests, is done when its stated documentation
criteria are met and verified against the files they name, and the change has been
reviewed and approved. The verification and the approval are recorded in the task or
in the pull request. A task that runs checks or demonstrations is not
documentation-only, even when it also records results. Every other task is done only
as stated above. This distinction waives no other requirement of this constitution.

CI runs lint, typecheck, and tests on every pull request. A red CI result blocks merge.

`converge` reports Converged before a pull request is opened.

Rationale: Done means the specified behavior is proven, and a failing check stops the
merge. For a documentation-only task, done means the stated records are correct,
verified, and approved.

### VI. Simplicity

The implementation is the simplest design that meets the spec. Code for a future
requirement is not written until it is included in the approved product scope and has
an approved specification and plan. Deferred functionality does not justify
speculative code or schema changes. The data model may leave room for a future need,
such as a nullable foreign key, only when an approved current requirement or an
explicitly approved technical decision justifies it.

The client is a responsive web application. A PWA, native application, or offline
mode is not introduced unless explicitly approved through a change to `docs/prd.md`.

The immediate implementation priority is a usable, polished product suitable for an
isolated pilot with sample data. Longer-term requirements remain deferred until they
are explicitly brought into the approved scope.

Rationale: Simplicity keeps implementation focused on approved product needs while
allowing the product to evolve in a controlled manner.

### VII. Visual Reference and Consistency

The approved POC screenshots in `docs/images/` MUST be referenced when building or
modifying the application's user interface.

The implementation SHOULD follow the screenshots' visual direction, including layout,
spacing, alignment, typography, colours, and component styling, wherever applicable.
Visual comparisons SHOULD use matching viewport dimensions. Any necessary deviation
MUST be documented and approved.

Screenshots are visual references only; they do not independently authorize new
features or functionality.

Rationale: Using the approved POC screenshots as a consistent visual reference keeps
the implemented application aligned with the intended design.

### VIII. Preserve and Improve Existing Functionality

Existing functionality delivered through Features 001–006 MUST remain part of the
product and continue to work.

The application MAY be improved through better UI, usability, navigation,
responsiveness, workflows, accessibility, and maintainability in accordance with the
approved PRD and specifications.

Removing existing functionality or materially changing established business rules,
financial behaviour, data integrity, permissions, or security requirements requires
explicit product approval and corresponding updates to the relevant documentation
and specifications. An approved specification MAY explicitly replace or change an
existing workflow.

An approved migration preserves original records, their history, and their
attribution, and creates the new records its approved mapping requires. For example,
VM-002 turns existing timeline activities into milestones and tasks without deleting
or rewriting the originals (SET-13).

Existing specifications may be retained as historical as-built records. They are
references, not authority over the current PRD or the approved specifications.

Rationale: Existing development work must be protected while allowing controlled
product improvements and a better user experience.

## Product Boundaries

The product is the **Vendor Management System (VM System)**, an internal web
application for ICON Design Consultants.

The application initially serves internal staff. The three recognized system roles
are:

- `ADMINISTRATOR`
- `OFFICE_TEAM`
- `ACCOUNTANT`

Staff access MUST be revocable. New system roles, vendor accounts, or client accounts
must not be introduced without explicit product approval and an update to the PRD.

The initial pilot uses an isolated environment and sample data before real project
data is introduced.

Client-facing access, external sharing, integrations, and other future capabilities
must follow the scope and approval requirements in `docs/prd.md`.

Client financial records and vendor financial records MUST remain distinct.
Financial history, reversals, and audit records MUST remain recoverable and
consistent.

Retention follows `docs/prd.md` section 9.6 and VM-003:

- Ordinary project documents MUST be retained for at least 3 years from the date the
  project is formally marked Completed. Reopening the project stops the clock; it
  starts again when the project is formally marked Completed again.
- Documents attached only to a vendor MUST be retained for as long as the vendor record
  exists.
- Financial records MUST be retained for the longer period required by applicable law
  and accounting policy.
- Legal documents MUST be retained for the longer period required by applicable law,
  contractual obligations, or ongoing disputes.
- Until document classification rules are defined, every document is kept.
- Records MUST NOT be permanently deleted while a retention obligation or legal hold
  applies.
- The application provides no document deletion, purge, or automated clean-up.

The end of a retention period does not by itself authorize deletion. Existing archive,
financial-history, and audit-trail safeguards, including Principle III, continue to
apply.

The approved PRD defines the current pilot scope, deferred capabilities, and future
product direction. A screenshot, historical specification, or proposed workflow
does not independently authorize a feature.

## Delivery Gates

A pull request for implementation work opens only when all of the following are true:

- The feature has a `spec.md` and a `plan.md` on its branch.
- The spec lists the PRD functional-requirement IDs it covers.
- The spec had no unresolved `NEEDS CLARIFICATION` item when it was planned for
  implementation. A deferred boundary specification may keep open decisions while it
  stays deferred.
- `converge` reports Converged.
- CI lint, typecheck, and tests are green.
- Existing functionality affected by the change has been checked for regressions.
- Applicable visual-reference requirements have been verified.

A separately approved documentation-baseline pull request follows the approach decided
under DEC-18. It does not change the one-feature-per-pull-request rule for
implementation.

Destructive database operations, data deletion, and changes to financial history
MUST NOT be performed without explicit approval.

## Governance

This constitution supersedes conflicting practice, including a technology
recommendation in the PRD that differs from Principle II. A stack change requires an
amendment here and a matching update to `docs/prd.md`.

Amendments are made in a pull request that edits this file. The pull request states
the rationale, bumps the version, and sets **Last Amended** to the amendment date.
Reviewers MUST reject work that violates a principle in this document.

Versioning follows semantic versioning:

- MAJOR: a principle is removed or redefined in a backward-incompatible way.
- MINOR: a principle or section is added, or guidance is materially expanded.
- PATCH: wording, clarification, or other non-semantic refinement.

The original adoption date is **Ratified**. Compliance is checked when a spec, plan,
or pull request is reviewed. Product scope is read from `docs/prd.md`. Feature work
follows that backlog through spec, plan, tasks, and converge.

**Version**: 2.3.0 | **Ratified**: 2026-10-23 | **Last Amended**: 2026-12-21