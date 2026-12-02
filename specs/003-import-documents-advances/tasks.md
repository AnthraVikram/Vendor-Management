---
description: "Task list for VM-003 Import, Documents & Advances"
---

# Tasks: VM-003 Import, Documents & Advances

**Input**: `specs/003-import-documents-advances/` — [spec.md](spec.md) (approved v1.0), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/http-api.md](contracts/http-api.md), [quickstart.md](quickstart.md). Governing: PRD v1.3, Constitution v2.2.1, [decisions.md](../decisions.md) through SET-20.

**Tests**: required (constitution V); guarded test database only. No schema change; no route change.

**Order**: roadmap stage 5, after VM-001 (completion date, VM-001-FR-055).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [ ] T001 Create `specs/003-import-documents-advances/verification.md` mapping every acceptance scenario and spec §10 test item to an existing or new test

## Phase 2: Foundational

None. Existing import, document and advance code is kept.

---

## Phase 3: User Story 1 — Import vendors from a spreadsheet (P1)

- [ ] T002 [P] [US1] Verify FR-001 to FR-010 against `api/tests/api/vendor-import*.test.ts`; add missing tests: repeated confirmation returns the first summary, concurrent duplicate between preview and confirmation, preview expiry and cell-value cleanup, another user's preview refused
- [ ] T003 [P] [US1] Write tests first for FR-011: phone and alternate phone compared with every vendor including archived ones, in the form and the import; GSTIN match refused; adjust `api/src/lib/import-duplicates.ts` only if a test fails

## Phase 4: User Story 2 — Keep documents safe and findable (P1)

- [ ] T004 [P] [US2] Verify FR-012 to FR-016 against `api/tests/api/documents.test.ts`; add content-mismatch tests for every accepted type (PDF, JPG, PNG, Word, Excel; at most 25 MB) and an archived document still attached and openable on a financial record
- [ ] T005 [P] [US2] Add a test that no deletion, purge or clean-up route exists for documents or financial records (FR-023, FR-024, SC-003) in `api/tests/api/excluded-routes.test.ts`

## Phase 5: User Story 3 — Enter and review client advances (P1)

- [ ] T006 [P] [US3] Verify FR-017 to FR-020 against `api/tests/api/client-advances.test.ts`: list in date order with net amount from VM-006; a reviewer's advance identical through both routes; the client-advances page reached from a dashboard tile lists exactly the advances that tile counts (US3 scenario 3); refusals return VM-006's reason (SC-004); the older route's role limit and shared rules are verified in VM-006 T007

## Phase 6: User Story 4 — Keep records for as long as the firm must (P2)

- [ ] T007 [US4] Write `api/tests/unit/retention.test.ts` first: retention start equals the VM-001-FR-055 completion date when Completed; reopened and unknown = not started; recompleted restarts from the new date; created-as-Completed uses its creation date; vendor-only documents have no start and are kept while the vendor exists; financial or legal classification takes precedence (FR-021, FR-022, FR-025 to FR-027)
- [ ] T008 [US4] Implement `api/src/lib/retention.ts` as a pure function used by nothing that deletes (research R-01)

---

## Phase 7: Polish & cross-cutting

- [ ] T009 Run lint, typecheck, `npm test` and the quickstart; `graphify update .`; `converge`

## Phase 8: Screenshot match (SET-26, 2026-12-02)

**Purpose**: any screen this module adds or changes looks exactly like the screenshots (FR-028).

- [ ] T037 Mock-ups of any new or changed screen without a screenshot approved by the Product Owner before it is built (VM-005-FR-042)
- [ ] T038 Import tables to `123103`, documents to `123224`, the client advances list to `122809`, with no dead space; side-by-side images in `verification.md` signed off by the Product Owner (FR-028, VM-005-FR-043)

## Dependencies & execution order

- US-01 to US-03 are independent verification work. US-04 needs VM-001's completion date (VM-001 tasks T035, T036).
- **Cross-module**: rules for advances stay in VM-006; screens are restyled by VM-005.

## Implementation strategy

Verification first (US-01 to US-03 in parallel), then the retention function. One pull request.
