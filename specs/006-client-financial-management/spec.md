# Feature Specification: 006 Client Financial Management

**Module**: VM-006 | **Phase**: Pilot | **Version**: 1.0 | **Created**: 2026-11-24 | **Revised**: 2026-11-29 | **Status**: APPROVED — PRODUCT OWNER

**Approval authority**: Product Owner, ICON Design Consultants. Aligned with approved VM-001, VM-002, VM-003, VM-004 and VM-005.

**Feature directory**: `specs/006-client-financial-management`

**PRD coverage**: FR-11, FR-12, section 9.2

## Purpose and scope

For each project the firm can see what it quoted, what the client approved and ordered, what has been received, and what remains outstanding, with a complete, unalterable history.

**In scope**: all rules, validation, states, calculations, history and attachments for client quotations, revisions, approvals, purchase orders, advances and receipts, including every rule for advances entered through 003.

**Owned elsewhere**: the advance entry and list journey (003), dashboard tiles (004), documents (003). Vendor money (007). GST rules (009).

## Clarifications

### Session 2026-11-29

- Q: When a newer quotation approval supersedes the approval a Submitted purchase order refers to, what happens to that purchase order? → A: Option C. It stays Submitted and labelled "Matches superseded approval (revision n)" and cannot be verified. A reviewer may reject it, or its submitter or a reviewer may withdraw it, each with a reason. A replacement for the new approval may be entered at any time. It leaves the "Awaiting verification" list and is shown separately as "Needs closing: approval superseded". Nothing changes it automatically.
- Q: How does a reviewer confirm that the amount in the attached document matches the amount entered? → A: Option A. A mandatory, explicit manual confirmation, separately for quotation approval and purchase-order verification, naming the document and the amount, recorded in the financial history. A mismatch blocks the action until corrected evidence is attached as a new attachment. No OCR or automatic matching.
- Q: May staff record money received, including advances, before any quotation revision is approved? → A: Option A. Yes, for every receipt type, under the normal entry, verification, rejection, withdrawal and reversal rules. Verified, unreversed receipts count as usual. The balance reads "Not available" until a revision is approved, and no overpayment warning appears until then.
- Q: Should every receipt type be refused when its date received is later than today? → A: Option A. Yes, for Advance, Stage payment, Final payment and Other alike, using today's date in India Standard Time. This matches current behaviour.

### Session 2026-12-02

- Q: Must the screens of this module look like the uploaded POC screenshots? → A: Yes, exactly. Every screen this module adds or changes follows VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043: it matches its screenshot in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) at the screenshot's width, has no dead space and fits the screen, and a screen without a screenshot is approved by the Product Owner as a mock-up before it is built.

## Roles and permissions

Reviewer means Administrator or Accountant.

| Action | Administrator | Accountant | Office Team |
|---|---|---|---|
| View every client financial record, document and history | Yes | Yes | Yes |
| Enter a receipt or client purchase order | Verified on entry | Verified on entry | Submitted |
| Verify or reject a receipt or purchase order | Yes | Yes | No |
| Reverse a verified receipt | Yes | Yes | No |
| Create a quotation, add a revision, submit a Draft | Yes | Yes | Yes |
| Withdraw a Draft (reason) | Any | Any | Only their own |
| Withdraw a Submitted revision (reason) | Yes | Yes | No |
| Mark Under review, approve or reject a revision | Yes | Yes | No |
| Cancel a verified purchase order (reason) | Yes | Yes | No |
| Withdraw a Submitted receipt or purchase order (reason) | Any | Any | Only their own |
| Attach a document to a Draft, Submitted or Under review record | Yes | Yes | Yes |
| Attach to a final record or an approval | Yes | Yes | No |
| Remove an attachment from an active record (reason) | Any | Any | Only their own |

Record states for attachments, as decided in historical Feature 006 (FR-042b, FR-042d) and built:

| Group | Quotation revision | Receipt | Purchase order | Attach | Remove an attachment |
|---|---|---|---|---|---|
| Active | Draft, Submitted, Under review | Submitted | Submitted | Every role | Allowed with a reason: reviewers any attachment, Office Team only attachments they added |
| Final | Approved, Rejected, Withdrawn | Verified (including verified on entry and existing advances), Rejected, Withdrawn, Reversed | Verified, Rejected, Withdrawn, Cancelled | Reviewers only | Refused for every role |
| Approval | A client approval, with its attachments added with the approval or afterwards | | | Reviewers only | Refused for every role |
| Supersede chain | Any attachment that supersedes, or is superseded by, another attachment on the same record, in any state | | | Correct only by a further supersede (VM-006-FR-042) | Refused for every role |

Removing an attachment never deletes, archives or changes the document.

## User Scenarios & Testing

### User Story 1 - Keep existing advances exactly as they are (Priority: P1)

Every advance already recorded keeps its meaning and totals.

**Why this priority**: existing financial history must never change.

**Independent Test**: compare existing advances and totals before and after.

**Acceptance Scenarios**:

1. **Given** existing advances and reversals, **When** this module is delivered, **Then** every value, author, time and total is unchanged.
2. **Given** an existing standing advance, **When** viewed, **Then** it shows as verified and recorded under the earlier feature, with no invented verification.

### User Story 2 - Record and verify money received (Priority: P1)

Staff enter receipts; reviewers verify, reject or reverse them.

**Why this priority**: the core financial control.

**Independent Test**: enter as each role and verify, reject, withdraw and reverse.

**Acceptance Scenarios**:

1. **Given** Office Team, **When** a receipt is entered, **Then** it is Submitted and counts nowhere as received.
2. **Given** a reviewer, **When** they enter a receipt, **Then** it is verified and counts at once.
3. **Given** a Submitted receipt, **When** a reviewer rejects it without a reason, **Then** it is refused.
4. **Given** a verified receipt, **When** it is reversed with a reason, **Then** a full-amount reversal is added, the receipt stays readable, and it cannot be reversed again.
5. **Given** a receipt that would exceed the approved amount, **When** saving or verifying, **Then** four figures are shown and nothing changes until confirmed.
6. **Given** Office Team, **When** they call verify, reject or reverse directly, **Then** the server refuses.
7. **Given** a project with no approved quotation revision, **When** a receipt of any type is entered and verified, **Then** it is saved and counted as received, the balance reads Not available, and no overpayment warning appears.
8. **Given** a receipt of any type dated tomorrow in India Standard Time, **When** it is entered, **Then** it is refused naming the date.

### User Story 3 - Quote the client and fix the approved amount (Priority: P1)

Staff prepare numbered revisions and reviewers approve one.

**Why this priority**: everything else refers to the approved amount.

**Independent Test**: run a quotation through revisions to a second approval.

**Acceptance Scenarios**:

1. **Given** a project with a quotation, **When** a second is created, **Then** it is refused.
2. **Given** an active revision, **When** another is created, **Then** it is refused naming the active one.
3. **Given** a revision Under review with a Quotation document, **When** approved, **Then** the approved amount is exactly that revision's amount.
4. **Given** no Quotation document, or a different amount supplied, **When** approving, **Then** it is refused.
5. **Given** a newer revision pending, rejected or withdrawn, **When** the approved amount is shown, **Then** the earlier approval still stands; **When** the newer is approved, **Then** the earlier shows as superseded and stays readable.
6. **Given** a revision Under review with a Quotation document, **When** the reviewer approves without confirming that the selected document shows the exact revision amount, **Then** approval is refused; **When** they confirm, **Then** the approval and the confirmation, with reviewer, time, document and amount, are saved together.
7. **Given** the reviewer finds the document shows a different amount, **When** they try to approve, **Then** approval is refused until a corrected document is attached as a new attachment, and the original document and its attachment history stay.

### User Story 4 - Record the client's purchase order (Priority: P2)

Staff record the client's order against the approved revision.

**Why this priority**: evidence of the client's commitment.

**Independent Test**: enter, verify, cancel and replace a purchase order.

**Acceptance Scenarios**:

1. **Given** an approval, **When** a purchase order with exactly its amount is entered, **Then** it is saved; **Given** any other amount, **Then** it is refused giving the approved amount.
2. **Given** no Purchase order document, **When** verifying, **Then** it is refused.
3. **Given** a possible duplicate number, or a newer pending revision, **When** saving, **Then** a warning must be confirmed.
4. **Given** a newer approval, **When** the earlier purchase order is viewed, **Then** it is unchanged and labelled as matching a superseded approval.
5. **Given** a Submitted purchase order with a Purchase order document, **When** a reviewer verifies it without confirming that the selected document shows the exact order amount, **Then** verification is refused; **When** they confirm, **Then** the verification and the confirmation are saved together with reviewer, time, document and amount.
6. **Given** a reviewer entering a purchase order, which is verified on entry, **When** they save without the document amount confirmation, **Then** it is refused.

### User Story 5 - Know what is outstanding and why (Priority: P1)

Staff see the balance and how it was worked out.

**Why this priority**: the question the firm asks most.

**Independent Test**: compare the balance with a hand calculation.

**Acceptance Scenarios**:

1. **Given** ₹18,40,000.00 approved and ₹6,50,000.00 verified, **When** the balance shows, **Then** it is ₹11,90,000.00 with its basis and the receipts counted.
2. **Given** no approved revision, **When** it shows, **Then** it says Not available with the reason, never ₹0.00.
3. **Given** receipts above the approved amount, **When** it shows, **Then** it says ₹0.00 outstanding and Overpaid by the excess.

### User Story 6 - Rely on an unalterable record (Priority: P1)

Nobody can quietly change financial history.

**Why this priority**: accountability.

**Independent Test**: attempt every change and deletion as each role and directly in the database as the application.

**Acceptance Scenarios**:

1. **Given** any role, **When** they try to edit or delete a saved financial record, **Then** no route allows it.
2. **Given** the application's own database access, **When** it attempts to change or delete a financial history row, **Then** the database refuses.
3. **Given** a multi-record action that fails part way, **When** it ends, **Then** none of it is saved.
4. **Given** the state changed since loading, **When** acting, **Then** it is refused with the current state.
5. **Given** an archived project, **When** acting, **Then** only reversing, rejecting and cancelling are allowed.

### Edge Cases

- The same entry is submitted twice with one submission identifier: one record results.
- A lower revision is approved after receipts exceed it: shows overpaid, no warning.
- Receipts are recorded before any approval and a revision is approved later: the balance becomes available at once, counting those receipts, and shows Overpaid if they exceed the approved amount, with no warning.
- A linked purchase order is cancelled later: its receipts still count.
- A Submitted purchase order's approval is superseded: it stays Submitted, cannot be verified, moves to "Needs closing: approval superseded", and a replacement may be entered for the new approval.
- An attached document is archived: it stays attached and openable.
- Several documents are attached: the reviewer selects the one checked, and only that document is recorded in the confirmation.
- The Quotation document is supplied with the approval itself: the confirmation names that document.
- A document amount does not match: no approval or verification is saved; the reviewer may reject under the normal rules or wait for a corrected document attached as a new attachment, which may supersede the original (VM-006-FR-042).
- An approval or verification fails after the confirmation was given: neither is saved.
- Two reviewers act on one record at once: one succeeds, the other is refused.

## Requirements

### Functional Requirements

#### Control

- **VM-006-FR-001** [Preserved | PRD FR-11, FR-12, FR-13 | H 006/FR-001, 006/FR-002]: The server MUST allow each action only as the permissions table states. Signed-out and revoked people MUST receive no amount.
- **VM-006-FR-002** [Preserved | PRD FR-13 | H 006/FR-003, 006/FR-049]: Nothing in this module may change another module's permissions or behaviour beyond VM-003-FR-018.
- **VM-006-FR-003** [Preserved | PRD 9.2 | H 006/FR-004]: Every amount MUST be Indian rupees, greater than zero, at most two decimals and ₹9,999,999,999,999.99, stored and compared exactly.
- **VM-006-FR-004** [Preserved | PRD FR-12, 9.2 | H 006/FR-005]: Records MUST be append-only. Verification, rejection, approval, reversal, withdrawal and cancellation MUST each be a new linked entry. A Draft is corrected by withdrawing and adding a revision.
- **VM-006-FR-005** [Preserved | PRD FR-12 | H 006/FR-006, 006/FR-007, 006/FR-008]: Each entry MUST record person and time from the session. An action on changed state MUST be refused. A multi-record action MUST save all or none.
- **VM-006-FR-006** [Preserved | PRD FR-12 | H 006/FR-009]: Every client amount MUST be the GST-inclusive total. The module MUST NOT calculate, split or store GST.
- **VM-006-FR-007** [Preserved | PRD FR-12 | H 006/FR-010]: Archiving or restoring a project MUST NOT change these records. While archived, only reversing a verified receipt, rejecting a Submitted receipt or purchase order, and cancelling a verified purchase order MUST be allowed.
- **VM-006-FR-008** [Preserved | PRD 9.2 | H 006/FR-011]: Nothing here may create or change a vendor, vendor payment or assignment, and no receipt may link to a vendor.

#### Advances and receipts

- **VM-006-FR-009** [Preserved | PRD FR-11 | H 006/FR-012, 006/FR-013]: Every existing advance, reversal and history entry MUST stay unchanged, shown as a receipt of type Advance in its existing state with no invented verification.
- **VM-006-FR-010** [Preserved | PRD FR-11 | H 006/FR-014, 003/FR-018, 003/FR-019]: An Advance MUST have an amount, a date received no later than today in India Standard Time, and optional method (Cash, Bank transfer, Cheque, UPI, Other), reference and note, on a non-archived project, and MUST NOT be edited or deleted.
- **VM-006-FR-011** [Preserved | PRD FR-11, FR-12 | H 006/FR-020, 003/FR-020]: A reviewer MUST be able to reverse a verified receipt of any type with a reason: full amount, once, as a new linked entry, allowed on an archived project, never itself reversed.
- **VM-006-FR-012** [Preserved | PRD FR-11 | H 006/FR-015]: Net client advances and dashboard totals MUST cover verified, unreversed advances only and give the same results for existing records.
- **VM-006-FR-013** [Preserved | PRD FR-12 | H 006/FR-016]: Receipt types MUST be Advance, Stage payment, Final payment or Other. Every type MUST have a date received no later than today in India Standard Time; a later date MUST be refused. All count to the balance; only Advance counts to advance totals.
- **VM-006-FR-014** [Preserved | PRD FR-12 | H 006/FR-017]: Office Team entry MUST be Submitted; reviewer entry MUST be verified on entry.
- **VM-006-FR-015** [Preserved | PRD FR-12 | H 006/FR-018]: A reviewer MUST be able to verify, or reject with a reason. Withdrawal MUST follow the permissions table and need a reason. Rejected and withdrawn receipts stay readable and never count.
- **VM-006-FR-016** [Preserved | PRD FR-12 | H 006/FR-019]: Only verified, unreversed receipts MUST count as received anywhere.
- **VM-006-FR-017** [Preserved | PRD FR-12 | H 006/FR-021]: A receipt MAY link to a verified, uncancelled purchase order or any approved revision of its project.

#### Quotations and approval

- **VM-006-FR-018** [Preserved | PRD FR-12 | H 006/FR-022]: A project MUST have at most one client quotation, starting at revision 1 in Draft with title, amount, date no later than today and optional note.
- **VM-006-FR-019** [Preserved | PRD FR-12 | H 006/FR-023, 006/FR-023a]: Revisions MUST be numbered without gaps, need a reason after the first, and be strictly sequential: at most one Draft, Submitted or Under review at a time.
- **VM-006-FR-020** [Preserved | PRD FR-12 | H 006/FR-024]: Every revision MUST stay readable with previous and new amounts.
- **VM-006-FR-021** [Preserved | PRD FR-12 | H 006/FR-025, 006/FR-025a]: Only these changes MUST be allowed: Draft to Submitted or Withdrawn; Submitted to Under review or Withdrawn; Under review to Approved or Rejected. Rejection and withdrawal need a reason. No action on one revision may change another.
- **VM-006-FR-022** [Improved | PRD FR-12 | H 006/FR-026]: Approval MUST need a Quotation document and the reviewer's document amount confirmation (VM-006-FR-049), take exactly the revision's amount, save all its parts together, and be refused once a newer revision exists.
- **VM-006-FR-023** [Preserved | PRD FR-12 | H 006/FR-027]: An approved revision MUST NOT be edited or reopened. Earlier approvals stay readable, shown as superseded by later ones.
- **VM-006-FR-024** [Preserved | PRD FR-12 | H 006/FR-028]: The approved client amount MUST be that of the latest approved revision, and stay so while a newer one is pending, rejected or withdrawn.

#### Client purchase orders

- **VM-006-FR-025** [Preserved | PRD FR-12 | H 006/FR-029]: A purchase order MUST reference one approval of its project with number, date no later than today and amount.
- **VM-006-FR-026** [Preserved | PRD FR-12 | H 006/FR-029a]: A number already used on the project, or on one with the same client name ignoring case and spacing, MUST warn and save only after confirmation.
- **VM-006-FR-027** [Improved | PRD FR-12 | H 006/FR-030]: Verification, and entry by a reviewer (verified on entry), MUST need a Purchase order document and the reviewer's document amount confirmation (VM-006-FR-049). Rejection MUST need a reason.
- **VM-006-FR-028** [Preserved | PRD FR-12 | H 006/FR-031]: A saved purchase order MUST NOT change. One current order per approval. A verified one MAY be cancelled by a reviewer with a reason and replaced.
- **VM-006-FR-029** [Preserved | PRD FR-12 | H 006/FR-032]: Its amount MUST equal the approved amount to the paisa, or be refused with the reason and the approved amount.
- **VM-006-FR-030** [Preserved | PRD FR-12 | H 006/FR-032a]: Entry while a newer revision is pending MUST warn and record the confirmation.
- **VM-006-FR-031** [Improved | PRD FR-12 | H 006/FR-032b]: After a newer approval, earlier orders MUST stay unchanged and be labelled "Matches superseded approval (revision n)"; no new order may use, and no Submitted order may be verified against, a superseded approval. Such a Submitted order MUST stay Submitted until a reviewer rejects it or its submitter or a reviewer withdraws it, each with a reason, and MUST NOT be changed, rejected or withdrawn automatically. A replacement order for the new approval MAY be entered while it remains. It MUST NOT appear in the "Awaiting verification" list; it MUST appear in a separate list headed "Needs closing: approval superseded".
- **VM-006-FR-032** [Preserved | PRD 9.2 | H 006/FR-033]: A client purchase order MUST NOT be treated as a vendor order or an invoice.

#### Balance

- **VM-006-FR-033** [Preserved | PRD FR-12 | H 006/FR-034]: Outstanding MUST be approved client amount minus the sum of verified, unreversed receipts of all types, exact to the paisa with no rounding, showing its basis and the receipts counted.
- **VM-006-FR-034** [Preserved | PRD FR-12 | H 006/FR-035]: Without an approved revision it MUST read Not available with the reason, never ₹0.00. This MUST NOT prevent entering, verifying, rejecting, withdrawing or reversing receipts of any type; verified, unreversed receipts count as received under VM-006-FR-016, and no overpayment warning (VM-006-FR-035) applies until a revision is approved.
- **VM-006-FR-035** [Preserved | PRD FR-12 | H 006/FR-036]: Exceeding the approved amount MUST warn with the approved amount, verified receipts, new amount and excess, and proceed only on recorded confirmation. Outstanding MUST never be negative; the excess shows as Overpaid.
- **VM-006-FR-036** [Preserved | PRD FR-12 | H 006/FR-037]: Only the approved amount, verified receipts and outstanding or overpaid amount MUST be shown as figures. No margin, variance or forecast.

#### History, documents and presentation

- **VM-006-FR-037** [Preserved | PRD FR-14 | H 006/FR-038, 006/FR-039, 006/FR-040]: Each project MUST show one client financial history in date order. Every action MUST add an entry nobody can change. Entries in the recent-changes feed (VM-004-FR-026) MUST carry no amount.
- **VM-006-FR-038** [Preserved | PRD FR-10, FR-12 | H 006/FR-041, 006/FR-042]: Project documents MUST be attachable to receipts, revisions, approvals and purchase orders of the same project, without copying or changing them. Quotation, Purchase order and Payment proof types are for projects only.
- **VM-006-FR-039** [Preserved | PRD FR-12 | H 006/FR-042a, 006/FR-042b]: Attaching MUST be a separate audited action that changes nothing else on the record, allowed by the record-state groups in the attachment table under Roles and permissions.
- **VM-006-FR-040** [Preserved | PRD FR-10, FR-12 | H 006/FR-042c]: Attaching and removing MUST be recorded in the record's and the document's history. Archived documents and archived projects refuse new attachments. Document storage, access, archiving and retention stay owned by VM-003 (VM-003-FR-012 to FR-016 and FR-021 to FR-027); VM-006 owns only the attachment links and their history.
- **VM-006-FR-041** [Preserved | PRD FR-12 | H 006/FR-042d]: Removal MUST be a recorded removal with a reason, only from an Active record as defined in the attachment table, never from a Final record, an approval or a supersede chain, and MUST NOT delete, archive or change the document.
- **VM-006-FR-042** [Preserved | PRD FR-12 | H 006/FR-042e]: A corrected document MUST be a new attachment that MAY supersede an earlier one on the same record with a reason. Both stay permanently attached.
- **VM-006-FR-043** [Preserved | PRD FR-12 | H 006/FR-042f]: One document MAY be attached to several records of its project, once at a time per record.
- **VM-006-FR-044** [Preserved | PRD FR-12 | H 006/FR-043, 006/FR-044, 006/FR-045]: Client finance MUST be one area of the project page including advances, with controls only for allowed roles, amounts exact to the paisa with Indian grouping and labelled incl. GST, and Awaiting verification in text.
- **VM-006-FR-045** [Preserved | PRD FR-12 | H 006/FR-046, 006/FR-047]: Each project MUST list records awaiting verification, excluding Submitted orders on a superseded approval (VM-006-FR-031). Each record MUST carry project, type, business date, amount, state, author and time so 010 can derive figures without re-entry.
- **VM-006-FR-046** [Preserved | PRD FR-05, FR-12 | H 006/FR-050]: The Budget & Costing and Procurement sections MUST stay text only and untouched by client finance.

#### Strengthened safeguards

- **VM-006-FR-047** [New | PRD 9.2]: The running application's database access MUST NOT be able to change or delete financial records, their decisions, their attachments' records or history entries. Adding entries and every existing operation MUST still work.
- **VM-006-FR-048** [New | PRD FR-11, 9.2]: Receipt entry and the older advance-only route MUST use one set of rules, the older route staying limited to reviewers. Repeating a submission that carries the same submission identifier MUST NOT create a second record. This confirms existing behaviour as a requirement.
- **VM-006-FR-049** [New | PRD FR-12, FR-14]: Before a reviewer approves a quotation revision, and separately before a reviewer verifies a client purchase order (including entry verified on entry), the reviewer MUST explicitly confirm that one selected attached document of the required type (Quotation, or Purchase order) shows exactly the amount being approved or verified. The confirmation MUST identify that document and display the amount and currency (Indian rupees) being confirmed. It MUST be recorded in the financial history with the reviewer, time, document reference and confirmed amount, saved together with the approval or verification, and never changed afterwards. Without the confirmation, or when the reviewer indicates the document shows a different amount, the approval or verification MUST be refused and nothing saved. Corrected evidence MUST be attached as a new attachment; the original document and its attachment history MUST stay. The check is manual: no OCR, automatic document reading or automatic amount matching.
- **VM-006-FR-050** [Clarified 2026-12-02 | PRD FR-16, 7.3]: Every screen this module adds or changes MUST look like the uploaded POC screenshots in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`), as VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043 define: an exact match at the screenshot's width where a screenshot exists, no dead space, and Product Owner approval of a mock-up before any screen without a screenshot is built. A screen is not complete until its side-by-side comparison is signed off by the Product Owner.

### Key Entities

- **Client quotation**, **quotation revision**, **status change**, **client approval**.
- **Client purchase order**, **decision**, **cancellation**.
- **Client receipt** (including advances), **decision**, **reversal**.
- **Financial attachment**, **attachment removal**. **History entry** (001).
- **Document amount confirmation**: reviewer, time, record, document reference and confirmed amount, recorded in the financial history with the approval or verification it supports.

### Calculations

| Figure | Formula | Test cases |
|---|---|---|
| Approved client amount | Amount of the latest approved revision | None approved; newer pending; newer rejected; second approval |
| Verified receipts | Sum of receipts verified and not reversed | Mixed types; Submitted, Rejected, Withdrawn and Reversed excluded |
| Outstanding | Approved minus verified, not below zero | 18,40,000.00 − 6,50,000.00 = 11,90,000.00; equal = 0.00; none approved = Not available, including when verified receipts exist |
| Overpaid | Verified minus approved when positive | 0.01 over; lower revision approved later |
| Net client advances | Sum of verified, unreversed Advance receipts | Other types excluded |

Currency is Indian rupees. Amounts are exact decimals; no figure is rounded.

### Error and exceptional states

| Situation | Result |
|---|---|
| Role not allowed | Refused; nothing saved |
| State changed | Refused naming the current state |
| Missing reason or document | Refused naming it |
| Date received, quotation date or purchase order date later than today (IST) | Refused naming the date |
| Attachment removal from a Final record, an approval or a supersede chain | Refused for every role |
| Missing document amount confirmation, or document amount does not match | Approval or verification refused; nothing saved |
| Purchase order amount differs from the approved amount | Refused giving the approved amount |
| Overpayment, duplicate number or pending revision | Warning; saved only on confirmation |

### Security, privacy and accessibility

Amounts go only to signed-in, active staff. Attachments follow document access rules. State is text as well as colour. Accessibility follows VM-005-FR-024 to FR-027.

## Success Criteria

- **SC-001**: Every balance equals a hand calculation to the paisa.
- **SC-002**: No route or application database action changes or deletes a financial record.
- **SC-003**: Every record shows who did what and when.
- **SC-004**: Existing advances and totals are identical before and after.
- **SC-005**: All existing automated tests for this module's behaviour still pass, except assertions directly superseded by VM-006-FR-031 (superseded-approval order listing) and VM-006-FR-049 (approval and verification now need the document amount confirmation), which are replaced by tests of those requirements and named beside each change.

## Test scenarios

Beyond the acceptance scenarios: the calculation test cases; every permission cell allowed and refused; concurrent review; repeated submission through both routes, and Office Team refused on the older route; archived-project corrections; supersede chains; attaching and removing in each Active and Final state for each role; future-dated receipts of each type refused at the IST day boundary; receipts before any approval; document amount confirmation for approval, for verification and for entry verified on entry, each refused without it, refused on a stated mismatch, recorded with reviewer, time, document and amount, and saved together with the action; a corrected document attached and the original kept; the restricted database access refusing update and delete on each protected table while every workflow passes.

## Dependencies

- 001 (identity, projects, history), 003 (documents, advance journey). Provides figures to 003, 004 and 010.

## Out of scope

- [Preserved | PRD 6.2 | H 006/FR-048] Client budget and internal cost estimate.
- Refunds, partial reversal, invoices, GST calculation, billing schedules, vendor money, ledgers, Tally and bank integration.
- OCR, automatic document reading and automatic amount matching.

## Implementation notes and technical defaults

No product decision is open. Historical Feature 006 settled its earlier questions and the 2026-11-29 session settled the rest; GST-inclusive amounts stay.

- **Financial history ordering**: the client financial history (VM-006-FR-037) is ordered oldest first by the time each action was recorded, with the recording sequence breaking ties. Business dates (date received, quotation date, purchase order date) are shown on each entry but MUST NOT reorder the history.
- **Financial-record protection**: VM-006-FR-047 is met by running the application under a database account that can read and create financial records but cannot update or delete them. Migrations use separate credentials. No schema change; the existing test-database safeguards stay unchanged.
- **Presentation of the superseded-approval labels** (VM-006-FR-031), following VM-005-FR-003 principles:
  - "Matches superseded approval (revision n)" is a label, not a state. It uses the Neutral (grey) treatment, matching the existing "superseded" label on an earlier approval. It is shown beside the purchase order's own state pill, which keeps its normal treatment (for example Submitted, Under way).
  - "Needs closing: approval superseded" is a list heading, not a status. It is plain heading text with a count, and has no status pill or colour of its own. Each order in the list shows its own state and the label above.
  - Neither introduces a new financial state.
  - Documentation sync (SYNC-01, resolved 2026-11-30): VM-005-FR-003's financial table now names "Matches superseded approval (revision n)" under Neutral and describes the list heading.
