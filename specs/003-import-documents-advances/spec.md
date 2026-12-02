# Feature Specification: 003 — Import, Documents & Advances

**Module:** VM-003  
**Phase:** Pilot  
**Status:** APPROVED — PRODUCT OWNER  
**Version:** 1.0  
**PRD coverage:** FR-09, FR-10, FR-11 (entry journey), Section 9.6

**Feature directory:** `specs/003-import-documents-advances`

## 1. Purpose and scope

Staff bring vendors in from spreadsheets, keep documents on vendors and projects, and enter and review client advances.

**In scope:**
- Vendor import from a published template through preview and confirmation.
- Document upload, access, archive, restore and retention.
- Client advance entry and list journeys.

**Owned by other modules:**
- Vendor records, validation and vendor rules: VM-001.
- Project records and completion dates: VM-001.
- Financial rules, validation, states, reversals, balances and history for advances: VM-006.
- Attaching documents to financial records: VM-006.
- Presentation, accessibility and shared interface behaviour: VM-005.

VM-003 presents and submits advance information. VM-006 determines the financial result.

## Clarifications

### Session 2026-12-02

- Q: Must the screens of this module look like the uploaded POC screenshots? → A: Yes, exactly. Every screen this module adds or changes follows VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043: it matches its screenshot in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) at the screenshot's width, has no dead space and fits the screen, and a screen without a screenshot is approved by the Product Owner as a mock-up before it is built.

## 2. Roles and permissions

| Action | Administrator | Office Team | Accountant |
|---|---|---|---|
| Upload, preview, confirm or cancel own import; read import history | Yes | Yes | Yes |
| Upload, open, archive and restore documents | Yes | Yes | Yes |
| Permanently delete a document | No | No | No |
| Enter an advance | Verified on entry (VM-006) | Submit for verification (VM-006) | Verified on entry (VM-006) |
| Reverse a verified advance | Yes | No | Yes |
| View advances and totals | Yes | Yes | Yes |

These permissions do not create additional system roles.

## 3. User scenarios and acceptance criteria

### User Story 1 — Import vendors from a spreadsheet (P1)

Staff bring existing vendor lists into the system without retyping or duplicating records.

**Acceptance scenarios:**

1. Given the published template, when a valid `.xlsx` or `.csv` is uploaded, every non-blank row is previewed as ready, rejected or possible duplicate. Nothing is saved during preview.
2. Given a possible duplicate, when it is not selected, it is skipped; when selected, it is imported after confirmation.
3. Given a confirmed preview, when it is confirmed again, no further vendor is created and the original summary is returned.
4. Given a preview older than 30 minutes or belonging to another user, when it is opened, confirmed or cancelled, the request is refused and no rows are shown.
5. Given a failure while saving, when confirmation ends, no vendor from that import exists and the user is informed.
6. Given a completed import, when its history is opened, it shows the person, time, file and each row's outcome and reason.

### User Story 2 — Keep documents safe and findable (P1)

Staff attach documents to vendors and projects and open them later.

**Acceptance scenarios:**

1. Given an active vendor or project, when an accepted file with a title and type is uploaded, it is listed and opens for signed-in staff.
2. Given a file whose content does not match its declared type, or which exceeds 25 MB, when uploaded, it is refused with a reason.
3. Given a signed-out or revoked user, when they use a document address, access is refused.
4. Given an archived document, when archived documents are shown, it can be opened and restored.
5. Given an archived vendor or project, when a document is uploaded, archived or restored, the action is refused and existing documents remain readable.
6. Given any role, when document deletion is attempted, no such action is available.

### User Story 3 — Enter and review client advances (P1)

Staff record client advances from a project and see what stands.

**Acceptance scenarios:**

1. Given an active project, when any role enters an advance through Client finance, it is saved in the state VM-006 defines for that role.
2. Given a project, when its advances are opened, each advance and reversal appears in date order with person, time and state, and the net amount supplied by VM-006.
3. Given the client-advances page reached from a dashboard tile, when it opens, it lists exactly the advances counted by that tile.
4. Given an entry refused by VM-006, when submitted, the refusal identifies the field or rule and nothing is saved.

### User Story 4 — Keep records for as long as the firm must (P2)

The firm can rely on records being retained in line with its obligations.

**Acceptance scenarios:**

1. Given a Completed project, when its ordinary-document retention start is determined, it is the project's current completion date.
2. Given that project is reopened, its retention period has not started; when it is completed again, the period starts from the new completion date.
3. Given a project with no known completion date, its retention period has not started and nothing may be removed.
4. Given a document attached directly to a vendor and not to a project, it is retained for as long as the vendor record exists. It is not automatically deleted.
5. Given a vendor document later classified as financial or legal, the applicable longer retention requirement takes precedence.

## 4. Edge cases

- A row becomes a duplicate between preview and confirmation: it is skipped unless it was approved and still passes the confirmation checks.
- A spreadsheet contains formulas, blank rows or more than 1,000 data rows.
- A document is archived while attached to a financial record: it remains attached and openable under VM-006.
- A document belongs to a vendor and no project: vendor-level retention applies.
- A vendor or project is archived: existing documents remain readable, but document changes are restricted.
- A project is reopened after completion: its ordinary project-document retention clock stops and restarts on the next formal completion.

## 5. Functional requirements

### 5.1 Vendor import

**VM-003-FR-001 — Supported import format**  
Every active role MUST be able to upload a vendor spreadsheet as `.xlsx` (first worksheet only) or `.csv`, using the one published set of headings. Other formats MUST be refused. A template MUST be downloadable.

**VM-003-FR-002 — File limits**  
A file over 25 MB, over 1,000 data rows, empty or unsupported MUST be refused in full with a reason and no preview.

**VM-003-FR-003 — Row preview and validation**  
Before saving, a preview MUST list each non-blank row as ready, rejected with reasons, or possible duplicate. A row that the vendor form would refuse, or whose GSTIN is already used, MUST be rejected. A rejected row MUST NOT affect later rows.

**VM-003-FR-004 — Possible duplicates**  
A row matching a phone number of an existing vendor or an earlier row in the same import MUST be marked as a possible duplicate and identify the match. It MUST be skipped unless selected for import.

**VM-003-FR-005 — Atomic confirmation**  
Confirmation MUST recheck the rows and create the ready and approved rows, their categories and their import history in one atomic operation, or save none of them and inform the user.

**VM-003-FR-006 — Single-use preview**  
A preview MUST be confirmable once. Repeating confirmation MUST return the first summary without creating additional vendors. A preview MUST expire after 30 minutes. A cancelled preview MUST NOT be confirmable.

**VM-003-FR-007 — Preview privacy and cleanup**  
Only its uploader may view, confirm or cancel a preview. Its cell values MUST be removed on confirmation, cancellation or expiry, no later than the next preview request after expiry. A scheduled cleanup job is not required.

**VM-003-FR-008 — Import summary**  
A summary MUST show imported, skipped and rejected counts, with the row number and reason for each row not imported.

**VM-003-FR-009 — Import history**  
Each confirmed import MUST be kept in history. Vendors created by an import MUST show which import created them.

**VM-003-FR-010 — Create-only behaviour**  
An import MUST only create vendors. It MUST NOT change, merge or archive an existing vendor.

**VM-003-FR-011 — Vendor duplicate checks**  
Phone numbers match when equal after removing spaces and dashes. Phone and alternate phone MUST be compared against every other vendor, including archived vendors, in both the vendor form and import flow. A phone match may be saved only after approval. A GSTIN match MUST be refused. VM-001 owns the underlying vendor validation rules.

### 5.2 Documents

**VM-003-FR-012 — Document upload and metadata**  
Staff MUST be able to upload a document to an active vendor or project with a title, type and optional note.

Document types MUST include:
- Agreement
- Drawing
- Registration certificate
- Photo
- Other

Project documents MUST additionally support:
- Quotation
- Purchase order
- Payment proof

Financial document attachment and financial-record behaviour remain owned by VM-006.

**VM-003-FR-013 — Accepted file types and size**  
Only PDF, JPG, PNG, Word and Excel files of at most 25 MB whose actual content matches their declared type MUST be accepted.

**VM-003-FR-014 — Authenticated access**  
A document MUST open only for signed-in staff with active access. No document may have a public address.

**VM-003-FR-015 — Archive and restore**  
Documents MUST be archivable and restorable, never permanently deleted through the system. Archived documents MUST be shown on request and remain openable. While their parent vendor or project is archived, documents MUST be read-only.

**VM-003-FR-016 — Financial document continuity**  
A document attached to a financial record MUST remain attached and openable when archived. Its financial relationship and history MUST follow VM-006. Archiving a document MUST NOT alter, reverse or delete the financial record.

### 5.3 Client advance journey

**VM-003-FR-017 — Project advance list**  
Each project MUST show its advances and reversals in date order with person and time, and the net amount received supplied by VM-006.

**VM-003-FR-018 — Entry, verification and reversal permissions**  
Who may enter, verify or reverse an advance MUST follow VM-006-FR-001. Office Team members enter advances for verification through Client finance receipt entry. The older advance-only entry route remains limited to reviewers, as built in Feature 006.

**VM-003-FR-019 — Client and vendor separation**  
Advances MUST be shown with the project's client name and MUST never be linked to a vendor or shown as a vendor payment.

**VM-003-FR-020 — No duplicated financial rules**  
The advance entry journey MUST contain no financial rule of its own. It MUST submit to VM-006 and show the result or refusal VM-006 returns. The older advance-only route and receipt entry MUST use the same VM-006 rules.

### 5.4 Retention

**VM-003-FR-021 — Ordinary project documents**  
Ordinary project documents MUST be kept for at least 3 years after the project is formally marked Completed. This replaces the former seven-year-from-upload rule.

**VM-003-FR-022 — Financial and legal records**  
Financial records MUST be kept for the longer period required by applicable law and accounting policy. Legal documents MUST be kept for the longer period required by law, contract or ongoing disputes.

**VM-003-FR-023 — No deletion during an obligation**  
Records MUST NOT be permanently deleted while a retention obligation applies. Reaching the end of a retention period MUST NOT by itself authorise deletion.

**VM-003-FR-024 — No system deletion or purge**  
The system MUST offer no deletion, purge or automated clean-up of documents or financial records.

**VM-003-FR-025 — Project retention start**  
A project's ordinary-document retention start MUST use its completion date under VM-001-FR-055. Reopening MUST stop the retention clock; completing again MUST restart it. Without a known completion date, the retention period MUST be treated as not started.

**VM-003-FR-026 — Vendor-level document retention**  
Documents attached directly to a vendor and not to a project MUST be retained for as long as the vendor record exists. They MUST NOT be automatically deleted. If a vendor document is classified as financial or legal, the longer applicable retention requirement MUST take precedence.

**VM-003-FR-027 — Undetermined document classification**  
Until document classification rules are formally defined, every document MUST be retained. No document may be automatically removed on the assumption that it is ordinary, financial or legal.

**VM-003-FR-028 — Screenshot match**  
Every screen this module adds or changes MUST look like the uploaded POC screenshots in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`), as VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043 define: an exact match at the screenshot's width where a screenshot exists, no dead space, and Product Owner approval of a mock-up before any screen without a screenshot is built. A screen is not complete until its side-by-side comparison is signed off by the Product Owner.

## 6. Key entities

- **Import preview**
- **Import run**
- **Import row**
- **Document**
- **Client advance** — owned by VM-006

## 7. Error and exceptional states

| Situation | Required result |
|---|---|
| Unreadable, empty, oversized or wrong-format import file | Refused in full with the reason |
| Expired, cancelled or another person's preview | Refused; no rows shown |
| Failure while confirming an import | Nothing saved; user informed |
| Stored document file missing | Plain message; document record remains |
| Signed-out or revoked user requests a document | Access refused |
| Document action attempted on archived parent | Action refused; existing document remains readable |
| Advance entry refused by VM-006 | Show the returned reason; save nothing |

## 8. Security, privacy and accessibility

- Uploaded files MUST be checked by content, not just filename or extension.
- Import preview data MUST be temporary and private to its uploader.
- Documents MUST be served only through an authenticated route.
- Document addresses MUST not expose public access.
- Financial records and attachments MUST preserve VM-006's history and integrity safeguards.
- Accessibility and shared interface behaviour MUST follow VM-005.

## 9. Success criteria

- **SC-001:** A 1,000-row file can be previewed and confirmed with every row accounted for.
- **SC-002:** No signed-out request receives a document.
- **SC-003:** No system action can permanently delete a document or financial record.
- **SC-004:** A reviewer's advance has the same state, history and totals whichever supported entry route carries it.
- **SC-005:** Existing automated tests for this module's behaviour continue to pass.
- **SC-006:** Vendor-level documents remain retained for as long as their vendor record exists.
- **SC-007:** Project document retention follows formal completion, reopening and subsequent completion dates.

## 10. Test scenarios

In addition to the acceptance scenarios, tests MUST cover:

- Repeated confirmation of an import.
- Concurrent duplicate creation between preview and confirmation.
- Preview expiry, cancellation and temporary data removal.
- Content mismatch for every accepted file type.
- A reviewer's advance compared between the two supported entry routes.
- Office Team refusal on the older advance-only route.
- Retention start for completed, reopened, recompleted, created-as-Completed and unknown-completion projects.
- Vendor-level document retention, including archived vendor records.
- Financial/legal classification taking precedence over ordinary retention.
- No document or financial-record deletion route.
- Archived document remaining attached and openable on a financial record.

## 11. Dependencies and ownership boundaries

- **VM-001:** Vendor records, vendor validation, project records, project completion dates and shared history.
- **VM-005:** Shared interface, accessibility and presentation.
- **VM-006:** All client advance rules, states, verification, reversals, balances, financial history and financial document relationships.

VM-003 provides document handling and the client advance entry/list journey. It MUST NOT duplicate vendor, project or financial business rules owned by these modules.

## 12. Out of scope

- Vendor payments and invoices.
- Allocating advances to costs.
- Separate client records.
- Report exports.
- Document version replacement.
- Permanent document deletion or record purging.
- Automated deletion or clean-up.
- Detailed document classification workflows beyond the retention rules approved here.
- Backup retention policy, which is handled separately.

## 13. Assumptions and unresolved decisions

- Vendor-level documents are retained for as long as the vendor record exists.
- Financial or legal classification, when applicable, takes precedence over ordinary retention.
- Until classification rules are formally defined, all documents are retained.
- No automated deletion or purge is introduced by this specification.

---