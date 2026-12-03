# Feature Specification: 007 Vendor Financial Management

**Module**: VM-007 | **Phase**: Deferred (not in the pilot) | **Created**: 2026-11-24 | **Revised**: 2026-11-30 | **Status**: Boundary draft with owner decisions. **Not implementation-ready.**

**Feature directory**: `specs/007-vendor-financial-management`

**PRD coverage**: none of FR-01 to FR-17. PRD sections 6.2 and 11 list vendor bills and payments as deferred. Proposed FR-18 is **not adopted** ([prd-amendments-proposed.md](../prd-amendments-proposed.md)); adopting it needs separate owner approval.

## Purpose and scope

The firm can see what it has ordered from each vendor, what it has paid, and what it still owes, with the same integrity as client finance and fully separate from it.

**Named by the owner**: vendor purchase orders, vendor costs, vendor payment tracking, vendor outstanding balances, vendor financial history. "Vendor costs" here means the amounts committed on vendor purchase orders; vendor bills are not recorded (DEC-09).

**Starts at**: a vendor purchase order, which is the commitment, created from exactly one VM-008 selection (VM-008-FR-014; VM-007-FR-014). Vendor quotations and their selection belong to VM-008.

**Owned elsewhere**: vendor and project records, roles and history storage (VM-001); milestone schedules and their prices (VM-002); document storage, access, archive and retention (VM-003); operational dashboards (VM-004); presentation (VM-005); client money (VM-006); vendor quotations and selection (VM-008); tax rules (VM-009); cross-project analytics (VM-010).

## Clarifications

### Session 2026-11-30

- Q: Who may record and correct vendor payments, and who may see vendor financial amounts? → A: Option B. Administrators and Accountants record vendor payments, saved as verified on entry, and they make corrections. All three roles may view vendor financial amounts. Office Team may not record or correct payments.
- Q: How do vendor advances relate to commitments, and what happens when a commitment changes after payments? → A: Option A. Every advance, and every payment, needs an existing commitment. Multiple advances are allowed. A commitment revision is a new numbered version; earlier versions stay readable. Payments stay unchanged and linked, and count against the current version. Any excess shows as "Overpaid by ₹X"; the balance is never negative.
- Q: Are vendor commitment and payment amounts GST-inclusive, GST-exclusive or either? → A: Option A. Every vendor amount is the GST-inclusive total payable to the vendor. VM-007 stores no GST figure and calculates no tax; any breakdown belongs to VM-009.
- Q: Which payment types, states, evidence and correction rules apply, and are vendor bills recorded? → A: Option A. Types Advance, Stage payment, Final payment and Other. States Verified (recorded by a reviewer) and Reversed. Each payment records date, amount and method; a reference is required for non-cash methods; a payment proof document is optional. Corrections are full reversals with a reason, then re-entry. A payment exceeding the current commitment needs a warning and recorded confirmation. Vendor bills are not recorded in VM-007.
- Q: What is a vendor purchase order in VM-007? → A: Option A. The commitment is the vendor purchase order itself. Each revision is a numbered purchase-order amendment. A signed purchase order may be attached; the system does not generate purchase-order documents.

### Alignment with approved VM-008 (SYNC-04, 2026-11-30)

No new owner question. The purchase-order handoff decided in approved VM-008 (VM-008-FR-014, FR-020) and DEC-21 is applied to VM-007-FR-014, FR-016, FR-017 and the permissions table. Who may amend a purchase order, and whether creating one needs a separate approval, stay open (DEC-21). VM-007 stays deferred.

### Session 2026-12-02

- Q: Must the screens of this module look like the uploaded POC screenshots? → A: Yes, exactly. Every screen this module adds or changes follows VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043: it matches its screenshot in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) at the screenshot's width, has no dead space and fits the screen, and a screen without a screenshot is approved by the Product Owner as a mock-up before it is built.

## Roles and permissions

Only the three existing roles. No permission is assumed from client finance.

| Action | Administrator | Accountant | Office Team |
|---|---|---|---|
| View vendor purchase orders, amendments, payments, balances and history | Yes | Yes | Yes |
| Record a vendor payment (verified on entry) | Yes | Yes | No |
| Correct a vendor payment by a full reversal | Yes | Yes | No |
| Create a vendor purchase order from a VM-008 selection (VM-008-FR-014) | Yes | Yes | No |
| Approve a vendor purchase order separately, or amend one | Not decided (DEC-21) | Not decided (DEC-21) | Not decided (DEC-21) |

## User Scenarios & Testing

Deferred module. Scenarios cover decided rules only; the rest wait for the open decisions.

### User Story 1 - Know what is owed to a vendor (Priority: P1)

Staff see, for a vendor and a project, the purchase order, what has been paid and what remains.

**Why this priority**: the module's main purpose.

**Independent Test**: compare a vendor's balance with a hand calculation from its purchase order and payments.

**Acceptance Scenarios**:

1. **Given** a purchase order of ₹4,00,000.00 and verified payments of ₹1,50,000.00, **When** the balance shows, **Then** it is ₹2,50,000.00 outstanding, with the purchase order and payments listed.
2. **Given** any staff role, **When** they open vendor finance, **Then** amounts, payments and history are visible.
3. **Given** any vendor financial record, **When** client balances are shown, **Then** it does not affect them, and the reverse.

### User Story 2 - Record a vendor payment (Priority: P1)

A reviewer records money paid to a vendor against its purchase order.

**Why this priority**: payment tracking is the core control.

**Independent Test**: record, overpay and reverse payments as each role.

**Acceptance Scenarios**:

1. **Given** an Administrator or Accountant, **When** they record a payment against a purchase order with type, date, amount, method and, for non-cash methods, a reference, **Then** it is saved as Verified.
2. **Given** an Office Team member, **When** they try to record or reverse a payment directly, **Then** the server refuses.
3. **Given** no purchase order for that vendor and project, **When** a payment, including an advance, is recorded, **Then** it is refused.
4. **Given** a payment by Bank transfer without a reference, **When** saving, **Then** it is refused naming the reference.
5. **Given** a payment that would exceed the current purchase order amount, **When** saving, **Then** a warning shows the figures and it saves only on a recorded confirmation.
6. **Given** a wrong payment, **When** it is reversed with a reason, **Then** a full reversal is added, the payment stays readable, and the correct payment is entered anew.

### User Story 3 - Amend a purchase order (Priority: P2)

The agreed amount changes after work has started.

**Why this priority**: scope and prices change during projects.

**Independent Test**: amend a purchase order after payments and check history and balance.

**Acceptance Scenarios**:

1. **Given** a purchase order with payments, **When** it is amended, **Then** a new numbered amendment becomes current, the earlier version stays readable, and every payment is unchanged.
2. **Given** an amendment lower than the verified payments, **When** the balance shows, **Then** it reads ₹0.00 outstanding and "Overpaid by ₹X".

### Edge Cases

- Several advances against one purchase order: all count.
- An amendment is lower than payments already made: Overpaid shows; no payment changes; no warning, because no payment is being saved.
- A payment is reversed after an amendment: the balance is recalculated against the current amendment.
- A vendor or project is archived with an outstanding balance: behaviour not decided (DEC-22).
- A signed purchase order or payment proof is archived in VM-003: it stays readable through its link.

## Requirements

### Functional Requirements

All requirements below are deferred. None is approved for implementation until the open decisions are settled, the module is planned, and the owner approves it.

#### Approved boundaries

- **VM-007-FR-001** [Deferred | PRD 6.2, 9.2]: Vendor financial records MUST be stored, calculated and shown separately from client financial records. No VM-006 figure may include a vendor record, and no VM-007 figure may include a client record.
- **VM-007-FR-002** [Deferred | PRD 9.2]: Vendor financial records MUST be append-only, corrected by new entries, with person and time on each.
- **VM-007-FR-003** [Deferred | PRD 9.2]: Amounts MUST be exact Indian rupees with two decimals.
- **VM-007-FR-004** [Deferred | PRD FR-13]: Every action MUST be authorised on the server for the three existing roles only.
- **VM-007-FR-005** [Deferred | PRD FR-04]: Each record MUST reference an existing vendor and project, and MUST NOT copy their details. Vendor GST registration details stay owned by VM-001.
- **VM-007-FR-006** [Deferred | PRD FR-08]: A vendor's milestone schedule price or costing sheet (VM-002-FR-046 to FR-053) MUST NOT become a purchase order or payment by itself.
- **VM-007-FR-007** [Deferred | PRD 6.2]: The module MUST NOT make payments, connect to a bank, or post to Tally or a ledger.
- **VM-007-FR-008** [Deferred | PRD 9.6]: Vendor financial records and their documents MUST follow VM-003-FR-022 to FR-024: kept for the longer period law and accounting policy require, never deleted while an obligation applies, and never purged automatically.
- **VM-007-FR-009** [Deferred | PRD FR-14, 9.2]: Every action MUST be recorded in history through the VM-001 framework. The running application's database access MUST NOT be able to change or delete vendor financial records or their history, following the approach of VM-006-FR-047.
- **VM-007-FR-015** [Deferred | PRD FR-10]: Signed purchase orders and payment proofs MUST be project documents under VM-003. VM-007 owns only the links between them and vendor financial records, and their history. VM-006 attachment rules MUST NOT be assumed to apply.

#### Owner-approved decisions

- **VM-007-FR-010** [Deferred | PRD 6.2, FR-13]: Only Administrators and Accountants MAY record vendor payments, which MUST be saved as verified on entry, and only they MAY correct them. All three roles MAY view vendor purchase orders, payments, balances and history. Office Team requests to record or correct a payment MUST be refused by the server (DEC-06, decided 2026-11-30).
- **VM-007-FR-011** [Deferred | PRD 6.2, 9.2]: Every vendor payment, advances included, MUST be linked to an existing purchase order for that vendor and project; a payment without one MUST be refused. A purchase order MAY have several advances. A purchase order MAY be revised only by adding a new numbered amendment; earlier versions MUST stay readable and MUST NOT change. Amending MUST NOT change any payment or its link. The outstanding balance MUST be the current amendment's amount minus the purchase order's verified, unreversed payments, never below zero; any excess MUST show as "Overpaid by ₹X" (DEC-07, decided 2026-11-30).
- **VM-007-FR-012** [Deferred | PRD 6.2, 9.2]: Every purchase order, amendment and payment amount MUST be the GST-inclusive total payable to the vendor. VM-007 MUST NOT store a GST figure, split an amount or calculate tax; any breakdown stays in attached documents until VM-009 defines otherwise (DEC-08, decided 2026-11-30).
- **VM-007-FR-013** [Deferred | PRD 6.2, 9.2]: A vendor payment MUST have a type (Advance, Stage payment, Final payment or Other), a date no later than today in India Standard Time, an amount and a method (Cash, Bank transfer, Cheque, UPI or Other). A reference MUST be given for every method except Cash. A payment proof document MAY be attached. A payment's states are Verified and Reversed only. A wrong payment MUST be corrected by a full reversal with a reason and a new entry; partial reversal and editing MUST NOT be offered. Recording a payment that would make the purchase order's verified payments exceed its current amendment MUST show a warning with the figures and save only on a recorded confirmation. Vendor bills MUST NOT be recorded in VM-007 (DEC-09, decided 2026-11-30).
- **VM-007-FR-014** [Deferred | PRD 6.2]: The commitment MUST be the vendor purchase order itself: one record with a purchase-order number, date, vendor, project, scope and GST-inclusive amount. Each revision MUST be a numbered purchase-order amendment under VM-007-FR-011. A signed purchase order MAY be attached. The system MUST NOT generate purchase-order documents (decided 2026-11-30). In line with approved VM-008-FR-014 and FR-020 (SYNC-04): (1) every purchase order MUST come from exactly one VM-008 selection and be created by an Administrator or Accountant; (2) it MUST hold the awarded BOQ lines and quantities, not only an amount; (3) its first amount MUST be the GST-inclusive amount agreed with the vendor, entered by the reviewer and supported by the vendor's confirmation document and the reviewer's confirmation in history, never the full quotation total; (4) it MUST keep its BOQ version, quotation revision, and milestone and section references; (5) quantity released by a reduction or cancellation MUST NOT reopen in VM-008 automatically; (6) VM-007's append-only, reversal and financial-history protections stay in force; (7) each purchase-order line MUST keep its original BOQ line identity and version, and a correction or replacement of that BOQ line MUST NOT move it (DEC-12D); (8) a purchase order MUST be created only from a selection on the open BOQ version, never from a closed selection (DEC-12G); (9) a later vendor quotation revision MUST NOT change an existing purchase order, its amount or its awarded quantities (DEC-12F); (10) the vendor confirmation behind the first amount MUST identify the awarded lines and quantities as well as the amount, and the reviewer MUST confirm both.
- **VM-007-FR-017** [Deferred | PRD 6.2]: A purchase order MUST belong to the selected VM-008 BOQ package of its project and keep that BOQ's milestone and section references where present. These references create or change no milestone, task, responsibility or schedule (VM-008-FR-009, FR-014; DEC-21, settled 2026-11-30).

#### Unresolved, depending on other decisions

- **VM-007-FR-016** [Owner approval | PRD 6.2]: [NEEDS CLARIFICATION: DEC-21 who may amend a vendor purchase order, and whether creating one needs a separate approval. Creation from a VM-008 selection by an Administrator or Accountant is settled in VM-007-FR-014]
- **VM-007-FR-018** [Owner approval | PRD 6.2]: [NEEDS CLARIFICATION: DEC-22 cancelling or closing a purchase order, purchase-order number rules, and what is allowed when the vendor or project is archived]
- **VM-007-FR-019** [Clarified 2026-12-02 | PRD FR-16, 7.3]: Every screen this module adds or changes MUST look like the uploaded POC screenshots in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`), as VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043 define: an exact match at the screenshot's width where a screenshot exists, no dead space, and Product Owner approval of a mock-up before any screen without a screenshot is built. A screen is not complete until its side-by-side comparison is signed off by the Product Owner.

### Key Entities (provisional)

- **Vendor purchase order**: the commitment; number, date, vendor, project, scope, current amendment, the VM-008 selection it comes from, its awarded BOQ lines and quantities, BOQ version, quotation revision, and milestone and section references.
- **Purchase-order amendment**: a numbered version with its GST-inclusive amount, reason, person and time.
- **Vendor payment**: type, date, amount, method, reference, linked purchase order, state.
- **Payment reversal**: full reversal of one payment, with reason, person and time.
- **Overpayment confirmation**: the figures shown and who confirmed, saved with the payment.
- **Vendor financial attachment link**: a link from a record to a VM-003 project document.

### Calculations (decided)

| Figure | Formula |
|---|---|
| Purchase-order amount | Amount of its current amendment |
| Paid | Sum of its Verified payments that are not reversed |
| Outstanding | Purchase-order amount minus Paid, not below zero |
| Overpaid | Paid minus purchase-order amount, when positive |

Exact decimals in Indian rupees; nothing is rounded.

### Error and exceptional states (decided)

| Situation | Result |
|---|---|
| Office Team records or reverses a payment | Refused |
| Payment with no purchase order | Refused |
| Non-cash payment without a reference | Refused naming the reference |
| Payment dated after today (IST) | Refused naming the date |
| Payment that would exceed the purchase order | Warning; saved only on recorded confirmation |
| Reversal without a reason, or of an already reversed payment | Refused |

## Success Criteria (provisional)

- **SC-001**: No vendor record changes any client figure, and the reverse.
- **SC-002**: Every vendor balance equals a hand calculation from its purchase order and payments.
- **SC-003**: Every amendment, payment and reversal shows who did it and when.

## Dependencies

- **VM-008**: how purchase orders are created from selected quotations (DEC-12, DEC-21).
- **VM-009**: any GST breakdown of vendor amounts.
- **VM-001**: vendors, projects, roles, history. **VM-002**: milestones, which a purchase order references only through its BOQ (VM-007-FR-017). **VM-003**: documents and retention.
- **VM-010**: may read vendor figures for analytics.
- **VM-006**: shared conventions only (append-only records, exact money, database protection). No rule is inherited.

## Out of scope

- Payment execution, bank integration, ledger, Tally, payroll, inventory and delivery tracking.
- Vendor bills and invoices; allocating payments to bills.
- Generating purchase-order documents.
- GST calculation or storage.

## Design principles for future specification (not requirements)

- Show purchase-order amount, paid and outstanding together, with the figures behind them one click away.
- Make the difference between a purchase order, an amendment and a payment obvious by wording and layout.
- Avoid re-entering vendor, project or scope already held elsewhere.
- Use VM-005 status treatments; vendor labels are a documentation sync item (SYNC-02).

## Reference only

`docs/StudioFlow — Financial Management & Vendor Costing.md` sections 9, 10 and 18 describe proposals, not approved rules.

## Technical implementation notes

- Vendor finance uses its own tables, separate from client finance.
- History follows the VM-001 framework, ordered oldest first by recorded time, with the recording sequence breaking ties.
- Append-only protection follows the restricted-database-account approach of VM-006, extended to VM-007's tables.

## Implementation readiness

**Blocked** by the open parts of DEC-21 (amendment, and any separate approval of creation), DEC-22, the separation of client and vendor documents of shared types (DEC-29), the VM-008 decisions it depends on, PRD FR-18 adoption (DEC-28), and owner approval of this specification. No plan or tasks are written.
