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

- [X] T001 Create `specs/003-import-documents-advances/verification.md` mapping every acceptance scenario and spec §10 test item to an existing or new test

## Phase 2: Foundational

None. Existing import, document and advance code is kept.

---

## Phase 3: User Story 1 — Import vendors from a spreadsheet (P1)

- [X] T002 [P] [US1] Verify FR-001 to FR-010 against `api/tests/api/vendor-import*.test.ts`; add missing tests: repeated confirmation returns the first summary, concurrent duplicate between preview and confirmation, preview expiry and cell-value cleanup, another user's preview refused
- [X] T003 [P] [US1] Write tests first for FR-011: phone and alternate phone compared with every vendor including archived ones, in the form and the import; GSTIN match refused; adjust `api/src/lib/import-duplicates.ts` only if a test fails

## Phase 4: User Story 2 — Keep documents safe and findable (P1)

- [X] T004 [P] [US2] Verify FR-012 to FR-016 against `api/tests/api/documents.test.ts`; add content-mismatch tests for every accepted type (PDF, JPG, PNG, Word, Excel; at most 25 MB) and an archived document still attached and openable on a financial record
- [X] T005 [P] [US2] Add a test that no deletion, purge or clean-up route exists for documents or financial records (FR-023, FR-024, SC-003) in `api/tests/api/excluded-routes.test.ts`

## Phase 5: User Story 3 — Enter and review client advances (P1)

- [X] T006 [P] [US3] Verify FR-017 to FR-020 against `api/tests/api/client-advances.test.ts`: list in date order with net amount from VM-006; a reviewer's advance identical through both routes; the client-advances page reached from a dashboard tile lists exactly the advances that tile counts (US3 scenario 3); refusals return VM-006's reason (SC-004); the older route's role limit and shared rules are verified in VM-006 T007

## Phase 6: User Story 4 — Keep records for as long as the firm must (P2)

- [X] T007 [US4] Write `api/tests/unit/retention.test.ts` first: retention start equals the VM-001-FR-055 completion date when Completed; reopened and unknown = not started; recompleted restarts from the new date; created-as-Completed uses its creation date; vendor-only documents have no start and are kept while the vendor exists; financial or legal classification takes precedence (FR-021, FR-022, FR-025 to FR-027)
- [X] T008 [US4] Implement `api/src/lib/retention.ts` as a pure function used by nothing that deletes (research R-01)

---

## Phase 7: Polish & cross-cutting

- [X] T009 Run lint, typecheck, `npm test` and the quickstart; `graphify update .`; `converge` — done 2026-12-07: lint and typecheck clean; API 776, web 446 + 1 skipped, scripts 44; converge appended T039 (verification.md section 7)

## Phase 8: Screenshot match (SET-26, 2026-12-02)

**Purpose**: any screen this module adds or changes looks exactly like the screenshots (FR-028).

- [X] T037 Mock-ups of any new or changed screen without a screenshot approved by the Product Owner before it is built (VM-005-FR-042) — not needed: VM-003 adds and changes no screens (owner decision G3, 2026-12-07)
- [X] T038 Import tables to `123103`, documents to `123224`, the client advances list to `122809`, with no dead space; side-by-side images in `verification.md` signed off by the Product Owner (FR-028, VM-005-FR-043) — signed off by the Product Owner 2026-12-07: unchanged screens covered by the VM-005 sign-off of 2026-12-02; vendor documents in the VM-004 workspace pane approved from the captures in `visual/` (verification.md section 6)

## Dependencies & execution order

- US-01 to US-03 are independent verification work. US-04 needs VM-001's completion date (VM-001 tasks T035, T036).
- **Cross-module**: rules for advances stay in VM-006; screens are restyled by VM-005.

## Implementation strategy

Verification first (US-01 to US-03 in parallel), then the retention function. One pull request.

## Phase 9: Convergence

- [X] T039 After Product Owner approval of defect D-01 (`verification.md` section 5), make `GET /api/documents/:id/file` answer a missing stored file with a plain JSON message and no attachment headers, keeping the document record, and restore the held missing-file test in `api/tests/api/documents.test.ts` per spec section 7 (US2) (contradicts) — done 2026-12-07 after owner approval: existence check before download headers, 404 `FILE_MISSING`; tests `api/tests/api/documents.test.ts:193` and `:210`; API 778, web 446 + 1 skipped, scripts 44, lint and typecheck clean
