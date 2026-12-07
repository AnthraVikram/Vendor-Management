# Verification: VM-003 Import, Documents & Advances

**Branch**: `vm-003-import-documents-advances`, from `origin/main` `0985ef4` (approved 2026-12-07). After VM-004 merged (PR #15, `8f19d50`), `origin/main` was merged into this branch without rewriting history (`cea8d7d`, no conflicts, SET-23).
**Spec**: [spec.md](spec.md) v1.0. **Plan**: [plan.md](plan.md). **Tasks**: [tasks.md](tasks.md).

All API tests run against the guarded embedded test database only. Paths below are under `api/tests/` unless shown otherwise. "New" marks a test added by VM-003; every other test existed before and is unchanged.

## 1. Acceptance scenarios

### User Story 1: Import vendors from a spreadsheet

| Scenario | Test | Status |
|---|---|---|
| US1-1 preview of every non-blank row as ready, rejected or possible duplicate; nothing saved | `api/vendor-import.test.ts:111`, `:139`, `:148`; `unit/xlsx-read.test.ts:43` (blank rows) | Pass |
| US1-2 unselected possible duplicate skipped; selected one imported | `api/vendor-import.test.ts:229` | Pass |
| US1-3 repeated confirmation returns the original summary, no extra vendor | `api/vendor-import.test.ts:275` (sequential and parallel) | Pass |
| US1-4 preview older than 30 minutes or another person's is refused with no rows | `api/vendor-import.test.ts:394`, `:447` | Pass |
| US1-5 failure while saving leaves no vendor from the import | `api/vendor-import.test.ts:318`; `api/vendor-import-regression.test.ts:140` | Pass |
| US1-6 history shows person, time, file and each row's outcome and reason | `api/vendor-import.test.ts:339` | Pass |

### User Story 2: Keep documents safe and findable

| Scenario | Test | Status |
|---|---|---|
| US2-1 accepted file with title and type is listed and opens | `api/documents.test.ts:61`, `:97`, `:104`; New `api/documents.test.ts:210` (every accepted type downloads) | Pass |
| US2-2 content not matching the declared type, or over 25 MB, refused with a reason | `api/documents.test.ts:140`; New `api/documents.test.ts:167` (every accepted type, both ways) | Pass |
| US2-3 signed-out or revoked user refused | `api/documents.test.ts:125` | Pass |
| US2-4 archived documents shown on request, openable and restorable | `api/documents.test.ts:233` | Pass |
| US2-5 archived vendor or project: upload, archive and restore refused; documents readable | `api/documents.test.ts:266` | Pass |
| US2-6 no deletion for any role | `api/documents.test.ts:255`; New `api/excluded-routes.test.ts:51`, `:58`, `:71` | Pass |

### User Story 3: Enter and review client advances

| Scenario | Test | Status |
|---|---|---|
| US3-1 any role enters through Client finance; saved in the VM-006 state for that role | `api/client-finance-receipts.test.ts:65`; New `api/client-advances.test.ts:239` (reviewer, verified on entry), `:291` (Office Team, Submitted) | Pass |
| US3-2 advances and reversals in date order with person, time, state and VM-006 net amount | `api/client-advances.test.ts:44`, `:64`, `:106`; New `api/client-advances.test.ts:239` | Pass |
| US3-3 the page behind a dashboard total lists exactly what that total counts | `api/dashboard-summary.test.ts:148`; New `api/client-advances.test.ts:302` (every VM-006 state, API only) | Pass |
| US3-4 refusal names the field or rule and saves nothing | `api/client-advances.test.ts:73`; `api/client-finance-receipts.test.ts:100`; New `api/client-advances.test.ts:270` (same VM-006 reason on both routes) | Pass |

### User Story 4: Keep records for as long as the firm must

| Scenario | Test | Status |
|---|---|---|
| US4-1 a Completed project's retention start is its current completion date | New `unit/retention.test.ts:7`; New `api/retention-start.test.ts:20` | Pass |
| US4-2 reopened: not started; completed again: starts from the new date | New `api/retention-start.test.ts:20` | Pass |
| US4-3 no known completion date: not started, nothing removed | New `unit/retention.test.ts:11`; New `api/retention-start.test.ts:38` | Pass |
| US4-4 vendor-only document kept while the vendor record exists, never deleted automatically | New `unit/retention.test.ts:15`; New `api/excluded-routes.test.ts:58` | Pass |
| US4-5 financial or legal classification takes precedence | New `unit/retention.test.ts:19` (classification is an input only; DEC-03 stays open) | Pass |

## 2. Spec section 10 test items

| Item | Test |
|---|---|
| Repeated confirmation of an import | `api/vendor-import.test.ts:275` |
| Concurrent duplicate creation between preview and confirmation | `api/vendor-import.test.ts:293`; `api/vendor-import-regression.test.ts:117` |
| Preview expiry, cancellation and temporary data removal | `api/vendor-import.test.ts:376`, `:394`, `:416`, `:428` |
| Content mismatch for every accepted file type | New `api/documents.test.ts:167` (PDF, JPG, JPEG, PNG, DOCX, XLSX, DOC, XLS) |
| A reviewer's advance compared between the two entry routes | New `api/client-advances.test.ts:239` |
| Office Team refusal on the older advance-only route | `api/client-advances.test.ts:145`; New `api/client-advances.test.ts:291` |
| Retention start: completed, reopened, recompleted, created-as-Completed, unknown | New `api/retention-start.test.ts:20`, `:38`; New `unit/retention.test.ts` |
| Vendor-level retention, including archived vendor records | New `unit/retention.test.ts:15`; New `api/excluded-routes.test.ts:58` (no row or file removal for any document, archived vendors included) |
| Financial or legal classification taking precedence | New `unit/retention.test.ts:19` |
| No document or financial-record deletion route | New `api/excluded-routes.test.ts:51`, `:58`, `:71`; `api/documents.test.ts:255`; `api/client-advances.test.ts:96` |
| Archived document remaining attached and openable on a financial record | `api/client-finance-attachments.test.ts:220`; New `api/client-finance-attachments.test.ts:234` (archived through the document route; the advance, its history and totals unchanged) |

## 3. Functional requirements

| Requirement | Evidence |
|---|---|
| FR-001 formats, first worksheet, template | `api/vendor-import.test.ts:93`, `:139`, `:168` |
| FR-002 file limits | `api/vendor-import.test.ts:168`; `unit/xlsx-read.test.ts:97` to `:150`; `api/vendor-import-regression.test.ts:169` (1,000 rows, SC-001) |
| FR-003 row validation; a rejected row never blocks later rows | `api/vendor-import.test.ts:148`; `unit/import-rows.test.ts`; `unit/import-duplicates.test.ts:61` |
| FR-004 possible duplicates, by vendor and earlier row | `api/vendor-import.test.ts:111`, `:190`; `unit/import-duplicates.test.ts:29`, `:55` |
| FR-005 atomic confirmation with recheck | `api/vendor-import.test.ts:293`, `:318`; `api/vendor-import-regression.test.ts:140` |
| FR-006 single use, 30-minute expiry, cancel | `api/vendor-import.test.ts:275`, `:376`, `:394` |
| FR-007 uploader only; cell values removed | `api/vendor-import.test.ts:376`, `:394`, `:416`, `:428`, `:447` |
| FR-008 summary with row reasons | `api/vendor-import.test.ts:229`, `:339` |
| FR-009 history; vendor shows its import | `api/vendor-import.test.ts:229` (vendor `import_run`), `:339` |
| FR-010 create only | `api/vendor-import.test.ts:229`, `:293` |
| FR-011 phone, alternate phone and GSTIN against every vendor, archived included, form and import | `api/vendors.test.ts:214`; `api/vendor-import.test.ts:190`; New `api/vendor-import.test.ts:205`; New `api/vendors.test.ts:255` |
| FR-012 document types; three project-only types | `api/documents.test.ts:61`; `api/client-finance-document-types.test.ts:26`, `:35` |
| FR-013 accepted types, 25 MB, content check | `api/documents.test.ts:140`; New `:167` |
| FR-014 authenticated access only | `api/documents.test.ts:104`, `:125`; New `:210` |
| FR-015 archive, restore, read-only under an archived parent | `api/documents.test.ts:233`, `:266` |
| FR-016 financial document continuity | `api/client-finance-attachments.test.ts:220`; New `:234` |
| FR-017 project advance list | `api/client-advances.test.ts:44`, `:64` |
| FR-018 permissions follow VM-006 | `api/client-advances.test.ts:145`; `api/client-finance-receipts.test.ts:65`, `:79`; New `api/client-advances.test.ts:291` |
| FR-019 client name; never linked to a vendor | `api/client-advances.test.ts:44` (client name); the advance record has no vendor field; `api/client-finance-receipts.test.ts:100` refuses vendor fields |
| FR-020 no rules of its own; both routes use VM-006 | New `api/client-advances.test.ts:239`, `:270`; `api/client-finance-receipt-repeat.test.ts:79` |
| FR-021, FR-025 ordinary retention from formal completion | New `unit/retention.test.ts:7`, `:11`; New `api/retention-start.test.ts` |
| FR-022 financial and legal records | New `unit/retention.test.ts:19` |
| FR-023, FR-024 no deletion, purge or clean-up | New `api/excluded-routes.test.ts:51`, `:58`, `:71`; New `unit/retention.test.ts:28` |
| FR-026 vendor-level retention | New `unit/retention.test.ts:15`, `:19` |
| FR-027 every document retained until classification is defined | New `unit/retention.test.ts:28`; New `api/excluded-routes.test.ts:58` |
| FR-028 screenshot match | Section 6 below |

## 4. Edge cases and error states

| Case | Evidence | Status |
|---|---|---|
| Row becomes a duplicate between preview and confirmation | `api/vendor-import.test.ts:293` | Pass |
| Formulas, blank rows, more than 1,000 rows | New `unit/xlsx-read.test.ts` "reads a formula cell as its saved result"; `unit/xlsx-read.test.ts:43`, `:97`; `api/vendor-import.test.ts:168` | Pass |
| Document archived while attached to a financial record | New `api/client-finance-attachments.test.ts:234` | Pass |
| Vendor-only document | New `unit/retention.test.ts:15` | Pass |
| Archived vendor or project | `api/documents.test.ts:266` | Pass |
| Reopened after completion | New `api/retention-start.test.ts:20` | Pass |
| Section 7: stored document file missing gives a plain message; record remains | New `api/documents.test.ts:193`; normal downloads unchanged: New `api/documents.test.ts:210` | Pass (D-01 fixed, T039) |
| Section 7: every other row | Covered by the scenario tests above | Pass |

## 5. Defects found

### D-01 Missing stored file is sent as a broken download (reported 2026-12-07; fix approved and made 2026-12-07, T039)

- **Requirement**: spec section 7, "Stored document file missing: Plain message; document record remains".
- **Evidence**: a test that uploads a PDF, removes the stored file and requests `GET /api/documents/:id/file` receives status 500 with `Content-Type: application/pdf` and `Content-Disposition: attachment; filename="gone.pdf"`. The body is the generic JSON error `{"message":"Something went wrong."}`. The document record remains, as required.
- **Effect**: the Download link (`web/src/pages/documents-section.tsx:207`) is a plain link, so the browser saves a file named like the document that contains the error text, instead of showing a plain message.
- **Cause**: `api/src/modules/documents/routes.ts:221-226` sets the attachment headers before `res.sendFile`; a missing file reaches the general error handler as an unknown error (500), which keeps the headers already set. Present since Feature 003 (`5da7bdb`).
- **Fix (T039)**: the download route now checks that the stored file exists before it sets any download header. A missing file gets status 404, JSON `{"message": "The file for this document could not be found. The document record is kept.", "code": "FILE_MISSING"}`, with no `Content-Disposition` and a JSON content type. The document record and every other document behaviour are unchanged. No schema, route or migration change.
- **Tests**: `api/documents.test.ts:193` (missing file: not 500, JSON, no attachment header, `FILE_MISSING`, record still listed); `api/documents.test.ts:210` (PDF, JPG, PNG, DOCX, XLSX, DOC and XLS still download with exact bytes, media type, attachment name and `nosniff`). The missing-file test failed with status 500 before the fix and passes after it.
- **Browser effect**: the Download link is a plain link, so for a missing file the browser now opens the JSON message instead of saving a broken file. Playwright was not run: the browser tests answer `/api` from fixtures and cannot reach this server path.

## 6. Screenshot match (T037, T038)

- **T037 (G3, approved 2026-12-07)**: VM-003 adds no screens and changes none, so no mock-ups are needed.
- **T038**: the unchanged VM-003 screens are covered by the VM-005 sign-off of 2026-12-02 (`specs/005-ui-ux-overhaul/verification.md`: `122809` client advances list, `123103` import tables, `123224` document cards).
- **T038 signed off by the Product Owner (2026-12-07)**: the owner approved the T038 screenshot sign-off for VM-003, covering the unchanged screens above and the captures below.
- **Review item**: the vendor documents area as shown inside the VM-004 vendor workspace pane is a new composition. It was captured in `visual/` for review; VM-003 does not redesign it.

| Capture | Width | File | Owner sign-off |
|---|---|---|---|
| Vendor documents in the VM-004 vendor workspace pane | 1440 | `visual/vm004-workspace-vendor-documents-1440.png` | Approved 2026-12-07 (T038) |
| Vendor documents in the VM-004 vendor workspace pane | 1280 | `visual/vm004-workspace-vendor-documents-1280.png` | Approved 2026-12-07 (T038) |
| Vendor documents in the VM-004 vendor workspace pane | 1150 | `visual/vm004-workspace-vendor-documents-1150.png` | Approved 2026-12-07 (T038) |

Observation recorded with that review (no change made): at 1150 px the documents column sits between the directory pane and the profile column, so each card's file details wrap onto three lines beside the Download and Archive buttons. Every field and action is still shown.

## 7. Automated checks (T009, 2026-12-07)

| Check | Before VM-003 (`0985ef4`) | After |
|---|---|---|
| API tests (guarded embedded test database) | 757 passed, 102 files | 778 passed, 104 files (21 new; 776 before T039) |
| Web tests | 446 passed, 1 skipped | 446 passed, 1 skipped (no web change) |
| Script tests | 44 passed | 44 passed |
| Typecheck (`api`, `web`) | | Clean |
| Lint (`eslint .`) | | Clean |
| Quickstart scenarios | | Each mapped to a passing test in sections 1 to 4 |
| `graphify update .` | | Done |
| Spec Kit converge | | One task appended: T039 (D-01); done 2026-12-07 after owner approval |

### After merging `origin/main` with VM-004 (2026-12-08, merge `cea8d7d`)

| Check | Result |
|---|---|
| API tests (guarded embedded test database) | 784 passed, 105 files (VM-004 763 + VM-003 21) |
| Web tests | 470 passed, 1 skipped |
| Script tests | 44 passed |
| Typecheck (`api`, `web`) and lint | Clean |
| Playwright (fresh build, nothing left on port 4173) | 190 passed, 55 skipped (opt-in capture and review sessions), 0 failed; includes all 54 accessibility checks and the 4 VM-004 touch checks |
| `graphify update .` | Done |

After each API run the embedded test database shuts down and prints a "connection reset" message; it is not a test failure and appears on `0985ef4` as well.

Before the merge, Playwright was not run on this branch: VM-003 changes no screen or web code. After the merge it was run in full (table above), because the branch now carries VM-004's web code. The three captures in section 6 were taken from a temporary copy of the VM-004 commit `b8324db`, which was removed afterwards; the VM-004 branch is unchanged.
