---
description: "Task list for VM-006 Client Financial Management"
---

# Tasks: VM-006 Client Financial Management

**Input**: `specs/006-client-financial-management/` — [spec.md](spec.md) (approved v1.0), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/http-api.md](contracts/http-api.md), [quickstart.md](quickstart.md). Governing: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20.

**Tests**: required (constitution V); business-rule tests first; guarded test database only, including the restricted account.

**Order**: roadmap stage 6, after VM-003 and VM-004; last pilot module. Existing advances and totals must stay identical (SC-004).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [ ] T001 Create `specs/006-client-financial-management/verification.md` mapping every acceptance scenario, calculation case and test scenario to a test

---

## Phase 2: Foundational (blocks user stories 3, 4 and 6)

- [ ] T002 Write the additive Prisma migration for DocumentAmountConfirmation in `api/prisma/schema.prisma` and `api/prisma/migrations/`: "`client_approval_id` or `client_purchase_order_id` (exactly one)", `financial_attachment_id`, `document_type` (QUOTATION or PURCHASE_ORDER), `confirmed_amount` `DECIMAL(15,2)` INR, audit columns; append-only (FR-049)
- [ ] T003 Write tests first, then the restricted-role script `api/scripts/restricted-role.sql`, applied after migrations with `prisma db execute --file` using the migration credentials (no new dependency): read and insert on application tables; update or delete only on the allowlist in [research.md](research.md) R-02 (`staff_users`, `sessions`, `staff_invitations`, `otp_challenges`, `vendors`, the five vendor child tables for delete, `projects`, `vendor_project_links`, `project_sections`, `section_assignments`, `work_schedules`, `costing_sheet_files`, `documents`, `vendor_import_previews`, `milestones`, `milestone_vendors`, `tasks`); default-deny for everything else including financial tables, attachment records, the confirmation table, `history_entries` and the legacy `timeline_items`; safe to run again; migrations keep separate credentials (FR-047)
- [ ] T004 [P] Write `api/tests/api/restricted-role.test.ts`: under the restricted account, update and delete refused on each protected table; every workflow still passes; the role's rights equal the allowlist exactly; removing a vendor's project link succeeds under the restricted account (depends on VM-002 T021)

---

## Phase 3: User Story 1 — Keep existing advances exactly as they are (P1)

- [ ] T005 [P] [US1] Verify FR-009 and FR-012 against `api/tests/api/client-finance-legacy-advances.test.ts` and `client-finance-migration-rehearsal.test.ts`: every existing advance, reversal and total unchanged, shown as verified with no invented verification (SC-004)

## Phase 4: User Story 2 — Record and verify money received (P1)

- [ ] T006 [P] [US2] Verify FR-010, FR-011 and FR-013 to FR-017 against `client-finance-receipts.test.ts` and `client-finance-receipt-repeat.test.ts`; add future-dated receipts of each type at the IST boundary, and receipts before any approval counted with balance "Not available" and no overpayment warning (FR-034)
- [ ] T007 [P] [US2] Verify FR-048: one rule set for both entry routes; the older route limited to reviewers; repeated submission identifier creates one record in `api/tests/api/client-finance-receipt-repeat.test.ts` and `api/tests/api/client-advances.test.ts`

## Phase 5: User Story 3 — Quote the client and fix the approved amount (P1)

- [ ] T008 [P] [US3] Write tests first in `api/tests/api/client-finance-approvals.test.ts`: approval refused without the confirmation and on a stated mismatch; saved with the confirmation in history; Quotation document supplied with the approval is attached, confirmed and approved in one transaction or nothing is saved; a corrected document is attached as a new attachment and the original and its history stay (FR-022, FR-042, FR-049; US3 scenario 7)
- [ ] T009 [US3] Change approval in `api/src/modules/client-finance/quotations.ts` to accept `attachmentId` or `documentId` with `amountConfirmed: true`, attach under FR-038 and FR-039 when needed, and save attachment, confirmation and approval together (research R-01)
- [ ] T010 [P] [US3] Verify FR-018 to FR-021, FR-023 and FR-024 against `client-finance-quotations.test.ts`

## Phase 6: User Story 4 — Record the client's purchase order (P2)

- [ ] T011 [P] [US4] Write tests first in `api/tests/api/client-finance-purchase-orders.test.ts`: verification and reviewer entry verified on entry both need the confirmation; on entry the document is supplied, attached and confirmed in one transaction (FR-027, FR-049)
- [ ] T012 [US4] Change `api/src/modules/client-finance/purchase-orders.ts` accordingly, linking the confirmation to the purchase order itself
- [ ] T013 [US4] Write tests first, then compute the "Needs closing: approval superseded" list in `api/src/modules/client-finance/view.ts`: Submitted orders on a superseded approval stay Submitted, cannot be verified, leave "Awaiting verification", carry "Matches superseded approval (revision n)"; nothing changes them automatically (FR-031, FR-045)
- [ ] T014 [P] [US4] Verify FR-025, FR-026, FR-028 to FR-030 and FR-032 against existing purchase-order tests (`api/tests/api/client-finance-purchase-orders.test.ts`)
- [ ] T015 [US4] Build the confirmation step and the "Needs closing" list in `web/src/pages/client-finance/` to VM-005's rules (VM-005-FR-003, FR-020, FR-040; SET-17)

## Phase 7: User Story 5 — Know what is outstanding and why (P1)

- [ ] T016 [P] [US5] Verify FR-033 to FR-036 and every calculation case against `client-finance-summary.test.ts` and `client-finance-overpayment.test.ts` (exact to the paisa; not below zero; Overpaid; no margin or forecast)

## Phase 8: User Story 6 — Rely on an unalterable record (P1)

- [ ] T017 [P] [US6] Verify FR-004, FR-005, FR-037 and FR-039 to FR-043 against `client-finance-history.test.ts`, `client-finance-attachments.test.ts` and `client-finance-no-edit.test.ts` (append-only, history order, attachment states and removals, supersede chains); also verify FR-001 to FR-003 (every permission cell, amounts), FR-006 to FR-008 (GST-inclusive, archived project corrections, no vendor link), FR-044 and FR-046 against `client-finance-roles.test.ts`, `client-finance-archived.test.ts` and `client-finance-document-types.test.ts`
- [ ] T018 [US6] Run the full finance suite under the restricted account (T003, T004) and record the result in `verification.md` (SC-002)

---

## Phase 9: Polish & cross-cutting

- [ ] T019 Replace only assertions superseded by FR-031 and FR-049, naming each in the pull request (SC-005) (`api/tests/api/client-finance-*.test.ts`)
- [ ] T020 Document applying the restricted-role script per environment after migrations (VM-PILOT-FR-006) in `README.md` and the operations guide draft, using `prisma db execute --file api/scripts/restricted-role.sql` with the migration credentials
- [ ] T021 Run lint, typecheck, `npm test` and the quickstart; `graphify update .`; `converge`

## Phase 10: Screenshot match (SET-26, 2026-12-02)

**Purpose**: the new finance screens look exactly like the screenshots (FR-050). T022 comes before T015.

- [ ] T022 GATE: mock-up of the document amount confirmation step approved by the Product Owner before T015 starts (VM-005-FR-042)
- [ ] T023 Build the finance tables to `123103` and the "Needs closing" list to `122809`, exact amounts kept (DEV-08), with no dead space (VM-005-FR-041)
- [ ] T024 Side-by-side images at 1150 and 390 pixels in `verification.md`, signed off by the Product Owner (FR-050, VM-005-FR-043)

## Dependencies & execution order

- Phase 2 blocks US-03, US-04 and US-06. US-01, US-02 and US-05 are verification and can start first.
- **Cross-module**: the allowlist in T003 covers VM-001's and VM-002's new tables, so VM-006 runs after both are merged. Uses VM-003 documents and the advance journey; VM-004 reads its money figures.

## Implementation strategy

Verify existing behaviour first (US-01, US-02, US-05), then the confirmation (US-03, US-04), then the restricted account. One pull request.
