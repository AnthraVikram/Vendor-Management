# Feature Specification: 009 GST & Financial Compliance

**Module**: VM-009 | **Phase**: Deferred (not in the pilot; needs accountant input and separate approval) | **Created**: 2026-11-24 | **Revised**: 2026-11-30 | **Status**: Boundary draft with owner decisions. **Deferred — not implementation-ready.**

**Feature directory**: `specs/009-gst-financial-compliance`

**PRD coverage**: none of FR-01 to FR-17 beyond existing vendor GST details (FR-02). Not listed in PRD sections 6.2 or 11. Proposed FR-20 is **not adopted** ([prd-amendments-proposed.md](../prd-amendments-proposed.md)); adopting it needs separate owner approval.

## Purpose and scope

The firm can see GST breakdowns of its client and vendor amounts, and produce the compliance summaries and reports its accountant needs, using tax rules the accountant recommends and the owner approves.

**Named by the owner**: GST-related financial information, tax calculations, tax classifications, relevant compliance data and financial compliance reporting.

**Owns**: the shared tax rules (rates, classifications and their effective dates), the calculation framework that applies them, the GST breakdowns it derives, and compliance summaries and reports.

**Does not own**: client financial records (VM-006), vendor financial records (VM-007), vendor quotations and their stated GST basis and comparison (VM-008), vendor GST registration details (VM-001), general cross-project analytics (VM-010).

No tax rate, classification, formula, deadline or report format is defined here. Each needs accountant input and separate owner approval (DEC-13).

## Clarifications

### Session 2026-11-30

Owner decisions supplied directly, without a question round.

- Q: What is VM-009's scope? → A: GST breakdowns for both client and vendor financial records. Client records stay owned by VM-006 and vendor records by VM-007; their calculations stay completely separate. VM-009 owns the shared tax rules and calculation framework. VM-008 keeps quotation GST basis and comparison. VM-009 never takes ownership of, or duplicates, another module's records.
- Q: What does VM-009 deliver? → A: GST breakdowns of client and vendor amounts, accountant-oriented compliance summaries, and relevant compliance reports. Not GST return filing, government portal submissions, e-invoicing, ledger accounting, Tally integration or automated tax advice. Specific calculations, report formats and statutory requirements need accountant input and separate approval.
- Q: Do new tax rules affect historical records? → A: No. A newly approved rule applies only to eligible records from its approved effective date onward. Existing records and historical amounts are never recalculated, and a rate or classification change never rewrites them. Each calculation keeps the rule version and effective date it used.
- Q: Who decides tax classifications? → A: The accountant recommends; the Product Owner approves before a rule becomes active. Every approved rule has a recorded approval and effective date. Nothing is invented or approved automatically; any future automated suggestion is never authoritative without approval.
- Q: Who may do what in VM-009? → A: Administrators and Accountants maintain tax settings and approved rules; all three roles view compliance summaries and reports. Activating a statutory rule needs an accountant recommendation and Product Owner approval. No new roles; no change to other modules' permissions.
- Q: Where do tax figures come from? → A: From the original records owned by VM-006 or VM-007, with only the approved rules effective for each record, keeping links to the source client record, vendor record, quotation, purchase order or payment. Financial records are never copied into a second source of truth. Any manual adjustment is recorded separately, justified, attributable and auditable, and never overwrites the source amount.

### Session 2026-12-02

- Q: Must the screens of this module look like the uploaded POC screenshots? → A: Yes, exactly. Every screen this module adds or changes follows VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043: it matches its screenshot in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) at the screenshot's width, has no dead space and fits the screen, and a screen without a screenshot is approved by the Product Owner as a mock-up before it is built.

## Roles and permissions

Only the three existing roles. "Product Owner" is a governance approval, not a system role.

| Action | Administrator | Accountant | Office Team |
|---|---|---|---|
| View compliance summaries, reports and GST breakdowns | Yes | Yes | Yes |
| Maintain tax settings and approved rules | Yes | Yes | No |
| Record the accountant's recommendation and the Product Owner's approval that activate a statutory rule | Yes | Yes | No |
| Create, review or approve a manual adjustment (VM-009-FR-015) | Not decided (DEC-13) | Not decided (DEC-13) | Not decided (DEC-13) |

A statutory rule becomes active only when both the accountant's recommendation and the Product Owner's approval are recorded.

## User Scenarios & Testing

Deferred module. Scenarios cover decided rules only.

### User Story 1 - Activate a tax rule only with approval (Priority: P1)

The firm's tax rules are always ones its accountant recommended and its owner approved.

**Why this priority**: every figure depends on the rules being right.

**Independent Test**: try to activate a rule with and without the recorded recommendation and approval.

**Acceptance Scenarios**:

1. **Given** a rule with an accountant recommendation and Product Owner approval recorded, with an effective date, **When** it is activated, **Then** it applies from that date.
2. **Given** a rule missing either record, **When** activation is tried, **Then** it is refused.
3. **Given** an Office Team member, **When** they try to maintain tax settings, **Then** the server refuses.

### User Story 2 - See GST breakdowns without changing any financial record (Priority: P1)

Staff see how client and vendor amounts break down, while the original records stay exactly as they are.

**Why this priority**: compliance information must never disturb financial history.

**Independent Test**: produce breakdowns for client receipts and vendor payments, then compare the source records before and after.

**Acceptance Scenarios**:

1. **Given** a verified client receipt and an active approved rule effective for it, **When** its breakdown is shown, **Then** it links to the receipt and the rule version used, and the receipt in VM-006 is unchanged.
2. **Given** a vendor payment, **When** its breakdown is shown, **Then** it is calculated separately from any client figure and the payment in VM-007 is unchanged.
3. **Given** any staff role, **When** they open compliance summaries and reports, **Then** they can view them.

### User Story 3 - Keep history unchanged when rules change (Priority: P1)

A rate or classification change affects only future eligible records.

**Why this priority**: historical financial records must never be rewritten.

**Independent Test**: approve a new rule version and check earlier records and breakdowns.

**Acceptance Scenarios**:

1. **Given** records before a new rule's effective date, **When** the rule is activated, **Then** their amounts and earlier breakdowns are unchanged and still show the rule version they used.
2. **Given** a new rule, **When** activated, **Then** no function to recalculate earlier records exists.
3. **Given** an existing breakdown, **When** its rule or that rule's effective date is later changed, **Then** the breakdown, the rule version it used and the source record are unchanged.

### Edge Cases

- A rate or classification changes during a project: earlier eligible records keep their rule version; later ones use the new rule (which business date governs each transaction type is open in DEC-13).
- A record is backdated, or entered late after a new rule took effect: treatment not decided (DEC-13); its business date and entry timestamp are both kept.
- A manual adjustment is recorded: it appears as a separate, labelled adjustment beside the original amount, which is unchanged.
- A record has no rule effective for it: no breakdown is shown and the reason is stated; nothing is guessed.
- A source record is reversed in VM-006 or VM-007: its treatment in breakdowns and summaries is not decided (DEC-13).
- A vendor is not GST-registered, or its registration changes: treatment not decided (DEC-13); registration details are read from VM-001.

## Requirements

### Functional Requirements

All requirements below are deferred. None is approved for implementation until DEC-13 is settled with accountant input, PRD FR-20 is adopted, the module is planned, and the owner approves it.

#### Approved boundaries

- **VM-009-FR-001** [Deferred | PRD FR-12, 9.2]: Client financial amounts MUST stay the GST-inclusive totals recorded under VM-006-FR-006. VM-009 MUST NOT change, split or replace any VM-006 amount, field or screen; any breakdown is a separate VM-009 record.
- **VM-009-FR-002** [Deferred | PRD FR-02]: Vendor GSTIN and GST registration status MUST stay owned by VM-001 (VM-001-FR-050) and MUST be read, never copied. VM-001 holds no separate vendor legal name; whether VM-009 needs one is an open future requirement (DEC-30), not pilot scope.
- **VM-009-FR-003** [Deferred | PRD 8]: Tax rules and the calculation framework that applies them MUST live in this module only. VM-006, VM-007 and VM-008 MAY reference them and MUST NOT define their own.
- **VM-009-FR-004** [Deferred | PRD 8]: No statutory rate, classification, formula, deadline or report format may be invented, implemented or activated without a recorded accountant recommendation and Product Owner approval.
- **VM-009-FR-005** [Deferred | PRD 6.2, 8]: The module MUST NOT file GST returns, submit to any government portal, produce e-invoices, keep ledger accounts, integrate with Tally, or give automated tax advice.
- **VM-009-FR-006** [Deferred | PRD FR-13, FR-14]: Actions MUST be authorised on the server for the three existing roles and recorded in history through the VM-001 framework.
- **VM-009-FR-008** [Deferred | PRD FR-12, 9.2]: The GST basis of source amounts is already decided and MUST NOT be changed by VM-009 (DEC-08): client amounts are GST-inclusive (VM-006-FR-006); vendor purchase orders, amendments and payments are GST-inclusive with no GST stored in VM-007 (VM-007-FR-012); quotations keep the vendor-stated basis and are never converted for comparison (VM-008-FR-012); purchase orders start from the vendor-confirmed GST-inclusive amount (VM-008-FR-014).

#### Owner-approved decisions

- **VM-009-FR-009** [Deferred | PRD FR-12, 9.2]: VM-009 MAY provide GST breakdowns for client financial records (VM-006) and vendor financial records (VM-007). Client and vendor calculations MUST be completely separate: no figure may combine them. VM-009 MUST NOT take ownership of, duplicate or change another module's records (decided 2026-11-30).
- **VM-009-FR-010** [Deferred | PRD 8]: VM-009 MAY provide accountant-oriented compliance summaries and compliance reports, within the exclusions of VM-009-FR-005. Their content and formats are decided under DEC-13. General cross-project analytics stay with VM-010 (decided 2026-11-30).
- **VM-009-FR-011** [Deferred | PRD 9.2]: A newly approved tax rule MUST apply only to eligible records from its approved effective date onward, determined under VM-009-FR-016. Existing records, historical amounts and earlier breakdowns MUST NOT be recalculated, and a rate or classification change MUST NOT rewrite them. No historical recalculation function may exist. Each breakdown MUST keep the rule version and effective date it used (decided 2026-11-30).
- **VM-009-FR-012** [Deferred | PRD 8]: Tax classifications and statutory treatment MUST be recommended by the accountant and approved by the Product Owner before a rule becomes active. Each approved rule MUST record the recommendation, the approval (who and when) and its effective date. Nothing may be invented or approved automatically; any future automated suggestion MUST NOT become authoritative without that approval (decided 2026-11-30).
- **VM-009-FR-013** [Deferred | PRD FR-13]: Administrators and Accountants MAY maintain tax settings and approved rules, and record recommendations and approvals. All three roles MAY view compliance summaries, reports and breakdowns. Office Team requests to maintain settings MUST be refused by the server. No new role is created and no other module's permissions change (decided 2026-11-30).
- **VM-009-FR-014** [Deferred | PRD FR-14, 9.2]: Every calculation MUST use the original record owned by VM-006 or VM-007 and only the approved rules effective for that record, and MUST keep links to the source client record, vendor record, quotation, purchase order or payment. Financial records MUST NOT be copied into a second source of truth. Manual adjustments follow VM-009-FR-015 (decided 2026-11-30).
- **VM-009-FR-015** [Deferred | PRD FR-14, 9.2]: VM-009 MUST NEVER modify or overwrite a financial record owned by VM-006 or VM-007, or its history. Any future manual adjustment MUST be a separate, traceable VM-009 record linked to its source transaction, recording the reason, amount, applicable tax rule and version, effective date, supporting evidence where relevant (as a VM-003 document), person and timestamp. Adjustments MUST be shown distinctly from original amounts in breakdowns, summaries and reports, and MUST NOT silently change the source transaction or its financial history. Who may create, review and approve adjustments is not decided (DEC-13) (documentation clarification 2026-11-30, consistent with the approved source-of-figures decision).
- **VM-009-FR-016** [Deferred | PRD 9.2]: Every approved tax rule MUST have an effective date. The business date that decides which rule applies MAY differ by transaction type and MUST be established with the accountant for each relevant client and vendor transaction (DEC-13); none is defined here for quotations, approvals, purchase orders, receipts or payments. Each breakdown MUST keep both the source record's relevant business date and its entry timestamp. Treatment of backdated and late-entered records is not decided (DEC-13). Changing a tax rule or its effective date MUST NOT silently recalculate an existing breakdown or any historical financial record (documentation clarification 2026-11-30, consistent with the approved prospective-only decision).

#### Unresolved

- **VM-009-FR-007** [Owner approval | PRD 8]: [NEEDS CLARIFICATION: DEC-13 the specific calculations, classifications and rule format; compliance data, summaries and report formats; which business date governs rule applicability for each client and vendor transaction type; treatment of backdated and late-entered records; rounding; treatment of reversals, unregistered vendors and registration changes; and who may create, review and approve manual adjustments. Accountant input and Product Owner approval required]
- **VM-009-FR-017** [Clarified 2026-12-02 | PRD FR-16, 7.3]: Every screen this module adds or changes MUST look like the uploaded POC screenshots in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`), as VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043 define: an exact match at the screenshot's width where a screenshot exists, no dead space, and Product Owner approval of a mock-up before any screen without a screenshot is built. A screen is not complete until its side-by-side comparison is signed off by the Product Owner.

### Key Entities (provisional)

- **Tax rule**: classification, rate or treatment, version, effective date (required), recommendation, approval. Fields not final.
- **GST breakdown**: a derived record linked to one source record and the rule version used, keeping the source's relevant business date and entry timestamp; never a copy of the source amount.
- **Manual adjustment**: a separate record linked to its source transaction, with reason, amount, tax rule and version, effective date, supporting evidence where relevant, person and timestamp. Who creates, reviews and approves it is open (DEC-13).
- **Compliance summary or report**: definitions open (DEC-13).

## Success Criteria (provisional)

- **SC-001**: Every reported figure traces to its source record, the rule version used, and that rule's approval.
- **SC-002**: No VM-006 or VM-007 amount ever changes because of VM-009.
- **SC-003**: No client figure ever includes a vendor amount, and the reverse.
- **SC-004**: Activating a new rule, or changing a rule or its effective date, never changes any earlier record or breakdown.
- **SC-005**: Every manual adjustment is shown distinctly from original amounts and traces to its source transaction, reason, rule version and author.

## Dependencies

- **VM-006**: client records, read only. **VM-007**: vendor records, read only. **VM-008**: quotation GST basis, unchanged. **VM-001**: vendor GST registration details and history.
- **VM-010**: may read compliance figures for analytics, under VM-009's definitions.
- Accountant input for DEC-13.

## Out of scope

- GST return filing, government portal submissions, e-invoicing, ledger accounting, Tally integration, automated tax advice.
- Recalculating historical records.
- Changing amounts, fields or screens owned by VM-006, VM-007 or VM-008.

## Design principles for future specification (not requirements)

- Show each breakdown beside, never instead of, the original amount.
- Show the rule version and effective date with every figure.
- Make it obvious when no approved rule applies.

## Technical implementation notes

- Tax rules and breakdowns use their own tables; source records are referenced by identifier.
- Rule versions and breakdowns are append-only, protected as in VM-006-FR-047.

## Implementation readiness

**Blocked** by DEC-13 (accountant input), PRD FR-20 adoption, and owner approval of this specification. No plan or tasks are written.
