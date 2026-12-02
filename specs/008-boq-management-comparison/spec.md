# Feature Specification: 008 BOQ Management & Comparison

**Module**: VM-008 | **Phase**: Deferred (not in the pilot) | **Version**: 1.0 | **Created**: 2026-11-24 | **Revised**: 2026-11-30 | **Status**: APPROVED — PRODUCT OWNER. **Deferred — not implementation-ready.**

**Approval authority**: Product Owner, ICON Design Consultants. Approval covers the product requirements and module boundaries. It does not authorise implementation: VM-008 stays deferred until VM-008-FR-018, FR-019 and FR-021 are settled, PRD FR-19 is adopted, and the module is planned.

**Feature directory**: `specs/008-boq-management-comparison`

**PRD coverage**: none of FR-01 to FR-17. PRD sections 6.2 and 11 list project BOMs, vendor quotation intake and comparison as deferred. Proposed FR-19 is **not adopted** ([prd-amendments-proposed.md](../prd-amendments-proposed.md)); adopting it needs separate owner approval.

## Purpose and scope

The firm lists what a package of work needs, records what each vendor offers and quotes for it, compares like with like, and deliberately awards lines and quantities to one or more vendors. An award becomes a financial commitment only when its vendor purchase order is created in VM-007.

**Named by the owner**: bills of quantities, material and work items, quantities, specifications, vendor quotations, price comparisons and comparison workflows.

**Ends at**: a selection that awards specific lines and quantities of one issued BOQ version to one vendor, and the information handed to VM-007 for the single purchase order created from it.

**Owned elsewhere**: vendors, projects, roles and history storage (VM-001); milestones, tasks, milestone vendor responsibility, schedules and schedule prices (VM-002); document storage, access, archive and retention (VM-003); project sections and operational dashboards (VM-004); presentation (VM-005); client quotations (VM-006); vendor purchase orders and payments (VM-007); tax rules (VM-009); cross-project analytics (VM-010).

### Terms used in this specification

| Term | Meaning |
|---|---|
| Draft version | A BOQ version not yet issued; editable |
| Issued version | Immutable; the one issued version open for awards |
| Closed version | An earlier issued version, closed when a later one is issued |
| Award | A line and quantity named in a selection |
| Selected, not committed | Quantity in a selection still in force that has no purchase order yet. Not a financial commitment |
| Committed | Quantity in a selection whose VM-007 purchase order exists |
| Closed selection | A selection that had no purchase order when its version closed; it can never create a purchase order |
| Unawarded | BOQ line quantity not in any selection still in force |

## Clarifications

### Session 2026-11-30

- Q: How is a BOQ organised within a project, and how does it relate to sections and milestones? → A: Option A. A project may have several BOQs, each a named package of work (for example "Modular kitchen"). "BOQ" is the name for the POC's Bill of Materials record. Each BOQ may reference one VM-002 milestone and one project section for context only; these references create or change no task, responsibility, schedule or price. Lines hold item code, description, specification, approved makes, unit, quantity and drawing reference.
- Q: How are BOQs created and maintained, who may do it, and what happens when a BOQ changes after vendors have quoted? → A: Option A. Manual entry and Excel import from a published template, with a preview showing errors before saving. All three roles create, edit and issue BOQs. Issuing locks that version; any later change makes a new numbered version, and earlier versions stay readable. Each quotation stays tied to the version it quoted and is flagged "Quoted on version n" when a newer version exists.
- Q: How are vendors asked to quote, and how are quotations and revised quotations recorded? → A: Option A. Staff keep an invitation list for each issued BOQ version, chosen from any active vendor, with date asked and status (Asked, Received, Declined); nothing is sent automatically. All roles record quotations by entering a rate per BOQ line or importing the vendor's completed BOQ template, and attach the original file. A revised quotation from the same vendor is a new numbered revision that becomes current; earlier revisions stay readable.
- Q: How are quotations compared, including discounts, transport, other charges and GST? → A: Option A. Staff record line rates as quoted, the GST basis the vendor states (rates include or exclude GST), discount, transport and other charges as separate stated amounts, and the vendor-stated GST-inclusive total. The comparison shows lines side by side, flags missing lines, marks lowest and highest per line, shows extras in their own rows and the vendor-stated GST-inclusive total as the headline. Quotations on a different GST basis are labelled "Different GST basis: not directly comparable". Nothing is converted and no GST is calculated.
- Q: Who selects the winning quotation, and what passes to a VM-007 purchase order? → A: Option A. Any role may mark a quotation "Recommended" with a note; only Administrators and Accountants select; each selection produces exactly one purchase order, created by an Administrator or Accountant. (The original whole-quotation selection and the purchase-order amount in this answer are superseded by the refinement below.)

### Session 2026-11-30 (refinement)

- Q: How does selection work when vendors quote only some lines, or several vendors should share a BOQ? → A: Owner-approved refinement, superseding whole-quotation selection. (1) A vendor may quote any subset of BOQ lines. (2) A selection names the BOQ lines and quantities awarded. (3) A purchase order from a selection contains only the awarded lines and quantities; unquoted or unselected items are never included implicitly. (4) Several vendors may be selected against the same BOQ for different, non-overlapping awarded quantities. (5) The same BOQ quantity can never be awarded twice. (6) Discount, transport and other quotation-level charges stay at quotation level and are never allocated across lines automatically. (7) GST stays under the quotation GST decision above and VM-009. (8) Quotation, selection and purchase-order history is kept in full.
- Q: When only part of one BOQ line's quantity is awarded, how does that partial quantity work? → A: Option A. Any positive quantity up to the line's unawarded remainder, in the line's own unit, including decimals where the unit permits them. Several vendors may each be awarded part of the same line. Each line shows its awarded and remaining quantities, and an award exceeding the remainder is refused.
- Q: When a selection awards only some lines or quantities, how is the purchase order's GST-inclusive amount set? → A: Option A. For every selection, the Administrator or Accountant records the GST-inclusive amount agreed with the vendor for the awarded lines and quantities, attaches the vendor's confirmation, and confirms that the document shows exactly that amount. Awarded quantity × quoted rate per line, their sum and the quotation-level charges are shown separately as reference figures, labelled with the vendor's GST basis. GST is not calculated, extras are not allocated, and the purchase-order amount is not derived or pre-filled automatically.
- Q: Do units have a defined quantity precision (DEC-12A)? → A: Option A. BOQs use one fixed unit list, published with the import template. No., Each, Set and Lot take whole numbers; sq ft, sq m, rft, m, kg and litre take up to two decimal places. Every quantity on a BOQ line, quotation or award is checked against its unit; an invalid quantity is refused naming the rule. No free-text units or custom precision settings.
- Q: May a vendor quote for less than a line's full quantity (DEC-12B)? → A: Option A. Each quotation line records the vendor's offered quantity, defaulting to the full BOQ line quantity; it may be lower, never higher, and follows the unit's precision. An award is capped at the smaller of the offered quantity and the line's unawarded remainder. The comparison shows a "Partial offer" indicator when the offered quantity is below the BOQ quantity.
- Q: How do awards and remaining quantities carry over when a BOQ gets a new version after partial awards (DEC-12C)? → A: Option A. Only one BOQ version accepts awards at a time. Awards stay permanently with their original version, with their selections and purchase orders. When a new version is issued it carries forward only each line's unawarded remainder at that moment; the old version's remainder closes to new awards and its quotations can no longer be selected. Already-awarded quantities show on the new version as read-only "Awarded under version n". Quantity released later by a VM-007 reduction or cancellation does not reopen automatically; staff add it to a new version as an explicit line with a recorded reason. Old and new versions stay linked.
- Q: What happens to a line whose specification changes after some of its quantity has been awarded (DEC-12D)? → A: Option A. When editing a line that has awards, staff choose "Correction, same item" or "Replace with a new item" and give a reason. A correction keeps the same line, and the new version carries forward only its unawarded quantity. A replacement creates a new line with a new identity and a quantity entered and confirmed by staff, which need not equal the old remainder; the original line, its awards, quotations and purchase orders stay with their version, and the reason is recorded. Changing the unit of an awarded line is always a replacement. No award or purchase order transfers automatically; changes affecting a purchase order follow VM-007.

### Session 2026-11-30 (consistency review)

Owner-approved rules closing four consistency gaps, plus four owner-approved improvements.

- Q: Is a vendor's award limit cumulative (DEC-12E)? → A: Yes. A vendor's total awards on a BOQ line, across all its selections still in force, must not exceed its offered quantity. The maximum further award is the smaller of (offered quantity minus already awarded to that vendor on that line) and the line's remaining unawarded quantity. Enforced by the server cumulatively and atomically, including concurrent attempts. The interface shows offered, already awarded and remaining offered quantities. Replaced selections release quantity only when the replacement is valid under the version rules. Confirmed by the Product Owner: the cap is measured per vendor and BOQ line, across all the vendor's quotation revisions, against the offered quantity in its current revision.
- Q: What happens when a vendor submits a new quotation revision after a selection exists (DEC-12F)? → A: A selection always references the exact revision selected and never changes silently. If the vendor has a selection without a purchase order on that version, the new revision is recorded but does not become current until an Administrator or Accountant either keeps the existing selection (declining the new revision as current) or replaces the selection with one against the new revision, with a reason, keeping the earlier selection as replaced. A selection with a purchase order stays unchanged; a later revision never alters its purchase order, amount or awarded quantities. Changes to a purchase order stay under VM-007. No separate approval queue or role.
- Q: What happens to selections without a purchase order when a new BOQ version is issued (DEC-12G)? → A: The previous version closes permanently to new awards and to purchase-order creation. Selections with purchase orders stay unchanged. Selections without one become closed selections and can never create a purchase order. Their quantities neither return to the old version nor transfer to the new one; staff include them in a later version only explicitly, with a reason, through the normal quotation and selection process. The new version distinguishes committed, selected-not-committed, carried-forward, and new or replacement quantities. A selection without a purchase order is never a financial commitment.
- Q: Can a BOQ version be edited (DEC-12H)? → A: Draft versions may be edited, saved and re-imported by all three roles. Issuing makes a version immutable; any change after issue creates a new numbered version. Issued versions, quotation revisions, selections, awards, purchase-order handoffs and their history are never overwritten or deleted. Corrections to awarded lines follow DEC-12D.
- Improvements: (A) lowest and highest rates are marked only among quotations on the same GST basis, within the BOQ line's own unit; nothing is converted. (B) The vendor's confirmation must identify the awarded scope and quantities as well as the exact GST-inclusive agreed amount, and the reviewer confirms both; a full-package quotation alone is not enough for a partial award unless it explicitly covers that award. (C) Awarded, selected-not-committed, unawarded, carried-forward and replacement quantities are shown distinctly. (D) DEC-12D examples are recorded in VM-008-FR-020.

### Session 2026-12-02

- Q: Must the screens of this module look like the uploaded POC screenshots? → A: Yes, exactly. Every screen this module adds or changes follows VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043: it matches its screenshot in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) at the screenshot's width, has no dead space and fits the screen, and a screen without a screenshot is approved by the Product Owner as a mock-up before it is built.

## Roles and permissions

Only the three existing roles. Vendors have no accounts; ICON staff record everything.

| Action | Administrator | Accountant | Office Team |
|---|---|---|---|
| View BOQs, invitations, quotations, comparisons, awards and selections | Yes | Yes | Yes |
| Create, edit and re-import a Draft BOQ version, and issue it | Yes | Yes | Yes |
| Start a new version from an issued one | Yes | Yes | Yes |
| Keep the invitation list | Yes | Yes | Yes |
| Record a quotation or a quotation revision | Yes | Yes | Yes |
| Mark a quotation Recommended (with a note) | Yes | Yes | Yes |
| Select a quotation and award lines and quantities (with a reason) | Yes | Yes | No |
| Replace a selection that has no purchase order (with a reason) | Yes | Yes | No |
| Keep a selection or replace it after a new quotation revision (DEC-12F) | Yes | Yes | No |
| Create the purchase order from a selection, recording and confirming the agreed amount and scope | Yes | Yes | No |

## User Scenarios & Testing

Deferred module. Scenarios cover decided rules only.

### User Story 1 - Prepare and issue a BOQ (Priority: P1)

Staff list what a package of work needs and fix the version vendors quote on.

**Why this priority**: every quotation and award depends on it.

**Independent Test**: create, edit and import a draft, issue it, and revise it.

**Acceptance Scenarios**:

1. **Given** a project, **When** a BOQ named "Modular kitchen" is created with lines, **Then** it is listed with the project's other BOQs as a Draft.
2. **Given** an Excel file in the published template, **When** it is imported into a Draft, **Then** a preview shows each row's errors and nothing is saved until confirmed.
3. **Given** a Draft version, **When** staff edit lines, save, or re-import, **Then** the Draft changes and no new version is created.
4. **Given** a line with unit "Set" and quantity 2.5, **When** saved, **Then** it is refused because Set takes whole numbers; **Given** "sq ft" and 52.25, **Then** it is accepted.
5. **Given** a BOQ referencing a milestone and a section, **When** saved, **Then** no task, milestone responsibility, schedule or price changes.
6. **Given** an issued version, **When** any change is made, **Then** a new numbered Draft version is created and the issued version stays unchanged.

### User Story 2 - Ask vendors and record their quotations (Priority: P1)

Staff track who was asked and capture each vendor's offer against the exact lines.

**Why this priority**: comparison and awards need complete, matching quotations.

**Independent Test**: invite vendors, record a partial offer and a quotation revision, including one after a selection exists.

**Acceptance Scenarios**:

1. **Given** an issued BOQ version, **When** active vendors are added to its invitation list, **Then** each shows Asked with the date, and nothing is sent.
2. **Given** a vendor's completed copy of the template, **When** imported, **Then** each line's rate and offered quantity are captured and the original file is attached.
3. **Given** a vendor offering 30 of a 52 sq ft line, **When** recorded, **Then** the offered quantity is 30; **Given** an offered quantity of 60, **Then** it is refused as higher than the BOQ quantity.
4. **Given** a vendor's second offer with no selection for that vendor, **When** recorded, **Then** it becomes revision 2 and current; revision 1 stays readable.
5. **Given** a vendor with a selection that has no purchase order, **When** a new revision is recorded, **Then** it is saved but marked "Awaiting selection decision" and does not become current until a reviewer keeps or replaces the selection.

### User Story 3 - Compare like with like (Priority: P1)

Staff see where vendors differ and why.

**Why this priority**: the module's main purpose.

**Independent Test**: compare three quotations with missing lines, partial offers, extras and different GST bases.

**Acceptance Scenarios**:

1. **Given** three current quotations on one BOQ version, **When** compared, **Then** lines appear side by side with offered quantity, rate and reference value, missing lines are flagged, and lowest and highest rates are marked only among quotations on the same GST basis.
2. **Given** an offered quantity below the BOQ quantity, **When** compared, **Then** "Partial offer" is shown.
3. **Given** discount, transport and other charges, **When** compared, **Then** each shows in its own row and the vendor-stated GST-inclusive total is the headline.
4. **Given** one quotation with GST-exclusive rates among inclusive ones, **When** compared, **Then** it is labelled "Different GST basis: not directly comparable", excluded from the lowest and highest marking, and nothing is converted.
5. **Given** any comparison, **When** shown, **Then** no quotation is selected or awarded automatically.

### User Story 4 - Award quantities and hand them to VM-007 (Priority: P1)

Reviewers award lines and quantities to one or more vendors; a purchase order turns an award into a commitment.

**Why this priority**: it is the decision the comparison serves, and the start of every vendor commitment.

**Independent Test**: split one line between two vendors, test cumulative and duplicate limits, create purchase orders, record a quotation revision after selection, then issue a new BOQ version.

**Acceptance Scenarios**:

1. **Given** any role, **When** they mark a quotation Recommended with a note, **Then** it is recorded with person and time.
2. **Given** an Office Team member, **When** they try to select, award, keep or replace a selection, or create a purchase order, **Then** the server refuses.
3. **Given** a 52 sq ft line, vendor A offering 52 and vendor B offering 30, **When** a reviewer awards 30 to B and then 22 to A, each with a reason, **Then** both selections are saved and the line shows 52 awarded and 0 remaining.
4. **Given** that line is fully awarded, **When** a further award of any quantity is attempted, **Then** it is refused; **Given** vendor B offered 30, **When** 35 is awarded to B, **Then** it is refused as above B's offer.
5. **Given** a 52 sq ft line and vendor A offering 30, **When** 20 is awarded to A and a second selection tries to award A another 20, **Then** it is refused because only 10 of A's offer remains; the screen shows A's offered 30, awarded 20 and remaining offered 10.
6. **Given** two reviewers awarding the last 10 sq ft at the same moment, **When** both save, **Then** one succeeds and the other is refused with the current remainder.
7. **Given** a vendor that did not quote a line, **When** that line is included in its award, **Then** it is refused.
8. **Given** a selection on the issued version, **When** a reviewer creates its purchase order, **Then** exactly one purchase order exists, carrying vendor, project, BOQ package, BOQ version, quotation revision, awarded lines and quantities, and the BOQ's milestone and section references, and the selection's quantities become Committed.
9. **Given** that purchase order, **When** the reviewer saves it without the agreed GST-inclusive amount, without a vendor confirmation that identifies the awarded lines, quantities and that amount, or without confirming both scope and amount, **Then** it is refused; reference figures are shown, and the amount is never pre-filled.
10. **Given** only part of a package is awarded and the only document is the vendor's full-package quotation, **When** the purchase order is saved, **Then** it is refused unless that document explicitly covers the partial award.
11. **Given** a selection with no purchase order, **When** it is replaced with a reason, **Then** its quantities return to the remainder and the earlier selection stays readable as replaced.
12. **Given** a selection without a purchase order and a new quotation revision from that vendor, **When** a reviewer keeps the selection, **Then** the new revision stays recorded but not current; **When** the reviewer instead replaces it against the new revision with a reason, **Then** the new selection uses the new revision and the earlier one stays readable as replaced.
13. **Given** a selection with a purchase order and a new quotation revision from that vendor, **When** the revision is recorded, **Then** the selection, purchase order, amount and awarded quantities are unchanged.
14. **Given** version 1 with 20 sq ft committed, 10 sq ft selected but not committed and 22 sq ft unawarded on a 52 sq ft line, **When** version 2 is issued, **Then** version 1 closes; the 10 sq ft selection becomes a closed selection that can never create a purchase order; version 2 carries forward 22 sq ft and shows 20 as committed under version 1 and 10 as selected-not-committed under version 1.
15. **Given** that closed selection, **When** ICON still wants the 10 sq ft, **Then** staff add it to a later version as an explicit line with a reason and it goes through quotation and selection again.
16. **Given** quantity released by a later VM-007 reduction or cancellation, **When** the BOQ is viewed, **Then** that quantity is not awardable until staff add it to a new version as an explicit line with a reason.
17. **Given** a 100 sq ft flooring line with 40 awarded, **When** staff fix a typo and choose "Correction, same item" with a reason, **Then** the new version keeps the same line with the unawarded quantity carried forward and the corrected text, and the 40 awarded stay with the earlier version.
18. **Given** the same line, **When** staff change vitrified tiles to engineered wood and choose "Replace with a new item" with a reason, **Then** the new version has a new line whose quantity staff enter and confirm (for example 65 sq ft), the original line keeps its 40 awarded and its purchase order on the earlier version, and nothing transfers.
19. **Given** a line with awards, **When** its unit is changed, **Then** it is treated as "Replace with a new item"; **When** staff save an edit to a line with awards without choosing correction or replacement, or without a reason, **Then** it is refused.

### Edge Cases

- A vendor declines: status Declined; no quotation is needed.
- A vendor quotes only some lines: missing lines are flagged; only quoted lines can be awarded to it.
- A vendor has several selections on one line: their total never exceeds its current offered quantity.
- A replaced selection is part of a closed version: its quantity does not return to anything; replacement is not possible on a closed version.
- Two reviewers award the same remainder at once: one succeeds, the other is refused with the current remainder.
- A new version is still in Draft: awards and purchase-order creation on the current issued version continue; the carry-forward is worked out when the new version is issued.
- A selection awaits a purchase order when a new version is issued: it becomes a closed selection; its quantity is shown as selected-not-committed under the old version and is not carried forward.
- A new quotation revision arrives while the vendor has a selection without a purchase order: it waits as "Awaiting selection decision" until a reviewer keeps or replaces the selection.
- A line with awards is corrected without changing the item (for example a typo): it keeps its identity; the corrected text applies to the carried-forward quantity only; awarded quantities keep the earlier version's wording.
- A line with awards changes to a different item or unit: a new line with a new identity replaces it in the new version; the original line and everything awarded on it stay with the earlier version.
- A replacement line's quantity differs from the old remainder (for example wastage added): staff enter and confirm it; the difference is not treated as an award or release.
- A line with no awards is edited in a new version: no correction-or-replacement choice is needed.
- A vendor is archived after quoting, or the project is archived during quoting: behaviour not decided (VM-008-FR-019).
- A selection must change after its purchase order exists: handled only through VM-007 amendment and cancellation rules (DEC-22); VM-008 never changes the award.

## Requirements

### Functional Requirements

All requirements below are deferred. None is approved for implementation until the remaining dependencies are settled, the module is planned, and the owner approves it.

#### Approved boundaries

- **VM-008-FR-001** [Deferred | PRD 6.2]: Vendor quotations MUST be separate from client quotations (VM-006), in records, figures and screens.
- **VM-008-FR-002** [Deferred | PRD 6.2]: Selection and awarding MUST be a deliberate action by an allowed person, never automatic and never by lowest price alone.
- **VM-008-FR-003** [Deferred | PRD 9.2]: An issued BOQ version, a quotation revision, a selection, an award and a purchase-order handoff MUST NOT be overwritten or deleted, and a new version or revision MUST NOT replace an earlier one's content or original document. Only a Draft BOQ version MAY be edited (DEC-12H).
- **VM-008-FR-004** [Deferred | PRD FR-04, FR-05]: Each record MUST reference existing vendors, projects and, where used, milestones and sections, without copying their details.
- **VM-008-FR-005** [Deferred | PRD FR-10]: Original BOQ, quotation and vendor confirmation files MUST be VM-003 project documents. VM-008 owns only the links between them and its records, and their history.
- **VM-008-FR-006** [Deferred | PRD 9.2]: Amounts, rates and quantities MUST be stored exactly; amounts in Indian rupees.
- **VM-008-FR-007** [Deferred | PRD FR-13, FR-14]: Every action MUST be authorised on the server for the three existing roles and recorded in history through the VM-001 framework.
- **VM-008-FR-008** [Deferred | PRD 6.2]: Automatic reading of PDFs or other files, AI recommendations, vendor self-service and an item library MUST NOT be included.
- **VM-008-FR-016** [Deferred | PRD FR-06, FR-08]: A BOQ line MUST NOT be, create or change a VM-002 task, milestone, schedule or schedule price.
- **VM-008-FR-017** [Deferred | PRD FR-14, 9.2]: Issued BOQ versions, quotation revisions, invitation status changes, recommendations, selections, awards, replacements, keep-or-replace decisions, closed selections, line change records and purchase-order handoffs MUST be kept and never overwritten or deleted. Changes to a Draft version MUST be recorded in history. The running application's database access MUST NOT be able to change or delete issued records, following the approach of VM-006-FR-047.

#### Owner-approved decisions

- **VM-008-FR-009** [Deferred | PRD 6.2]: A project MAY have several BOQs, each a named package of work. "BOQ" is the single record the PRD and POC call a Bill of Materials. A BOQ line MUST hold item code, description, specification, approved makes, unit, quantity and drawing reference. A BOQ MAY reference one VM-002 milestone and one VM-004 project section of the same project, for context only; these references MUST NOT create or change any task, milestone responsibility, schedule or schedule price (DEC-10, decided 2026-11-30).
- **VM-008-FR-010** [Deferred | PRD 6.2]: All three roles MAY create BOQs and MAY edit, save and re-import a Draft version. Lines MAY be entered by hand or imported from an Excel file using a published template, with a preview that shows each row's errors before anything is saved. Issuing MUST make the version immutable. Any change after issue MUST create a new numbered Draft version; issued versions MUST stay readable and unchanged. Each quotation MUST stay tied to the BOQ version it quoted and MUST be flagged "Quoted on version n" when a newer version exists. Corrections to lines with awards follow VM-008-FR-020 (DEC-11 and DEC-12H, decided 2026-11-30).
- **VM-008-FR-015** [Deferred | PRD 6.2, 9.2]: Every BOQ line MUST use a unit from one fixed list published with the import template. No., Each, Set and Lot MUST take whole numbers; sq ft, sq m, rft, m, kg and litre MAY take up to two decimal places. Every quantity on a BOQ line, quotation line or award MUST be greater than zero and valid for its unit, or be refused naming the rule. Free-text units and custom precision settings MUST NOT be offered (DEC-12A, decided 2026-11-30).
- **VM-008-FR-013** [Deferred | PRD 6.2]: Staff MAY keep an invitation list for each issued BOQ version, choosing any active vendor, recording the date asked and a status of Asked, Received or Declined. The system MUST NOT send invitations or quotations by email, SMS, WhatsApp or any other channel. All three roles MAY record a vendor quotation against one issued BOQ version, covering any subset of its lines, by entering each quoted line's rate and offered quantity or by importing the vendor's completed copy of the BOQ template with a preview of errors. Rates are always per the BOQ line's unit. The offered quantity MUST default to the BOQ line quantity and MAY be lower, never higher (DEC-12B). The original quotation file MUST be attached as a VM-003 project document. A revised quotation from the same vendor for the same BOQ version MUST be a new numbered revision; earlier revisions MUST stay readable and unchanged. It becomes the vendor's current quotation at once, unless the vendor has a selection without a purchase order on that version, in which case it MUST be marked "Awaiting selection decision" and become current only under VM-008-FR-011 (DEC-12F) (decided 2026-11-30).
- **VM-008-FR-012** [Deferred | PRD 6.2]: Each quotation MUST record its line rates and offered quantities as quoted, the GST basis the vendor states for those rates (including or excluding GST), discount, transport and other charges as separate stated amounts, and the GST-inclusive total payable as stated by the vendor. The comparison MUST show the lines of the same BOQ version side by side with offered quantity, rate and reference value, flag lines a vendor did not quote, show "Partial offer" where the offered quantity is below the BOQ quantity, mark the lowest and highest rate per line only among quotations on the same GST basis, within the line's own unit, show extras in their own rows, and show the vendor-stated GST-inclusive total as the headline figure. Quotations whose GST basis differs MUST be labelled "Different GST basis: not directly comparable" and MUST NOT be ranked together. VM-008 MUST NOT convert quantities, units or amounts between bases, or calculate GST; tax rules belong to VM-009 (DEC-08, decided for quotations 2026-11-30).
- **VM-008-FR-011** [Deferred | PRD 6.2, FR-13]: Any role MAY mark a current quotation "Recommended" with a note. Only Administrators and Accountants MAY select, with a written reason. A selection MUST reference the exact quotation revision selected, on the one issued version open for awards, and MUST list each awarded line and quantity. Each award MUST be for a line that vendor quoted, MUST be valid for the line's unit, and MUST NOT exceed the smaller of (a) the vendor's current offered quantity for that line minus the quantity already awarded to that vendor on that line in its selections still in force, and (b) the line's unawarded remainder; otherwise it MUST be refused showing these figures (DEC-12E). The server MUST check and save awards on one BOQ version one at a time, so that no quantity is awarded twice, including under concurrent attempts. Several selections, for the same or different vendors, MAY award different, non-overlapping quantities of the same BOQ. Quotation-level charges MUST NOT be allocated to awarded lines. A selection MAY be replaced, with a reason, only while its version is open and no purchase order exists from it; its quantities then return to the remainder and the earlier selection MUST stay readable as replaced. When a new quotation revision arrives from a vendor with a selection without a purchase order on that version, an Administrator or Accountant MUST either keep the selection, so that the new revision stays recorded but not current, or replace the selection with one against the new revision, with a reason; the selection MUST NOT change silently. A selection with a purchase order MUST stay unchanged whatever revisions follow (DEC-12 and its refinements, decided 2026-11-30).
- **VM-008-FR-020** [Deferred | PRD 6.2, 9.2]: Only one issued version of a BOQ MAY accept awards and purchase-order creation at a time. Awards MUST stay permanently with the version they were made on, together with their selections and purchase orders. When a new version is issued: the earlier version MUST close permanently to new awards, replacements and purchase-order creation; its quotations MUST NOT be selected; its selections with purchase orders MUST stay unchanged; its selections without purchase orders MUST become closed selections that can never create a purchase order; and each unchanged or corrected line MUST carry forward only its unawarded quantity, defined as the line quantity minus every quantity in selections still in force at that moment, committed or not. Quantities in closed selections MUST NOT return to the earlier version or transfer to the new one. Quantities committed under, or selected-not-committed under, an earlier version MUST be shown on the new version as read-only references and MUST NOT be awardable again. Quantity in a closed selection, or released later by a VM-007 reduction or cancellation, MAY be procured again only by staff adding it to a later version as an explicit line with a recorded reason, followed by the normal quotation and selection process. The link between versions MUST be kept, and each line MUST show its committed, selected-not-committed, carried-forward and remaining quantities, and whether it is new or a replacement (DEC-12C and DEC-12G, decided 2026-11-30). When a new version edits a line that has awards on an earlier version, staff MUST choose "Correction, same item" (for example fixing a typing error) or "Replace with a new item" (for example changing vitrified tiles to engineered wood) and give a reason, both recorded in history. A correction keeps the line's identity and carries forward only its unawarded quantity. A replacement MUST create a new line with a new identity and a quantity entered and confirmed by staff, which need not equal the old remainder; the original line, its awards, quotations and purchase orders MUST stay with their version, linked to the replacement. Changing the unit of a line that has awards MUST always be a replacement. No award, purchase order or purchase-order line MAY transfer to a corrected or replacement line automatically; any change affecting a purchase order MUST follow VM-007's rules (DEC-22) (DEC-12D, decided 2026-11-30).
- **VM-008-FR-014** [Deferred | PRD 6.2]: Each selection on the open version MUST produce exactly one VM-007 purchase order, created by an Administrator or Accountant; a closed selection MUST NOT produce one, and every vendor purchase order MUST come from a VM-008 selection. The purchase order MUST carry the selected vendor, project, BOQ package, exact BOQ version, selected quotation revision, the awarded lines and quantities only, and the BOQ's milestone and section references where present. Its first amount MUST be the GST-inclusive amount agreed with the vendor for the awarded lines and quantities, entered by the reviewer. It MUST be supported by the vendor's confirmation, attached as a VM-003 document, that identifies the awarded lines and quantities and states that exact amount; a full-package quotation alone is not sufficient for a partial award unless it explicitly covers that award. The reviewer MUST confirm that the document matches both the awarded scope and the amount, with person and time kept in history. Awarded quantity × quoted rate per line, their sum and the quotation-level charges MUST be shown only as reference figures labelled with the vendor's GST basis. The amount MUST NOT be calculated, derived or pre-filled; GST MUST NOT be calculated; extras MUST NOT be allocated. Until its purchase order exists, a selection MUST NOT be treated or shown as a financial commitment. Later quotation revisions MUST NOT change the purchase order, its amount or its awarded quantities; changes to it are VM-007 amendments and cancellations and MUST NOT change the selection, its awards or the quotation (decided 2026-11-30).

#### Unresolved dependencies

- **VM-008-FR-018** [Owner approval | PRD 6.2]: [NEEDS CLARIFICATION: DEC-10 confirm the decided line fields and unit list against ICON's actual BOQ template before planning]
- **VM-008-FR-019** [Owner approval | PRD 6.2]: [NEEDS CLARIFICATION: DEC-22 VM-007 purchase-order cancellation and closure rules that govern changes after a purchase order exists, and what happens when the vendor or project is archived during quoting]
- **VM-008-FR-021** [Owner approval | PRD 6.2, FR-09]: [NEEDS CLARIFICATION: DEC-31 whether the VM-003 import safeguards (file limits, content validation, private preview, single confirmation and expiry, VM-003-FR-001 to FR-008) apply to BOQ and quotation imports under VM-008-FR-010 and FR-013, in full or in part]
- **VM-008-FR-022** [Clarified 2026-12-02 | PRD FR-16, 7.3]: Every screen this module adds or changes MUST look like the uploaded POC screenshots in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`), as VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043 define: an exact match at the screenshot's width where a screenshot exists, no dead space, and Product Owner approval of a mock-up before any screen without a screenshot is built. A screen is not complete until its side-by-side comparison is signed off by the Product Owner.

### Key Entities (provisional)

- **BOQ**: a named package of work on one project, with optional milestone and section references.
- **BOQ version**: numbered; Draft (editable), Issued (immutable, open for awards) or Closed (a later version is issued); its lines; link to the version it came from.
- **BOQ line**: a stable line identity; item code, description, specification, approved makes, unit (from the fixed list), quantity, drawing reference; origin (carried forward, new, replacement, or re-included closed or released quantity) with its reason.
- **Line change record**: for a line with awards edited in a new version, the choice ("Correction, same item" or "Replace with a new item"), the reason, person and time, and for a replacement the link from the original line to the new one.
- **Unit**: a fixed list entry with its permitted precision.
- **Invitation**: vendor, BOQ version, date asked, status.
- **Vendor quotation** and **quotation revision**: vendor, BOQ version, GST basis, extras, vendor-stated GST-inclusive total, attached file; current, superseded, or awaiting selection decision.
- **Quotation line**: rate and offered quantity for one BOQ line.
- **Recommendation**: person, time, note.
- **Selection**: vendor, exact quotation revision, BOQ version, reason, person, time; state In force, Replaced, Committed (purchase order exists) or Closed (version closed without a purchase order).
- **Award**: one awarded line and quantity within a selection.
- **Keep-or-replace decision**: the reviewer's decision after a new quotation revision, with reason, person and time.
- **Purchase-order handoff**: the data passed to VM-007 under VM-008-FR-014, including the entered agreed amount, the vendor's confirmation document and the reviewer's scope-and-amount confirmation.

### Calculations and validation (decided)

| Figure or rule | Definition |
|---|---|
| Vendor awarded on a line | Sum of that vendor's award quantities on the line, in its selections still in force on the version, from any of its revisions |
| Vendor remaining offer | Vendor's current offered quantity on the line minus vendor awarded on that line |
| Awarded on a line | Sum of award quantities in all selections still in force on the version |
| Committed on a line | Part of awarded whose selections have purchase orders |
| Selected, not committed | Part of awarded whose selections have no purchase order |
| Remaining on a line | Line quantity minus awarded on the line |
| Maximum further award | Smaller of the vendor remaining offer and the remaining on the line |
| Carried forward at issue | Remaining on each unchanged or corrected line at the moment the next version is issued; a replaced line carries nothing forward |
| Quantity balance on an earlier version | Committed + selected-not-committed (closed) + carried forward = line quantity, for each unchanged or corrected line |
| Replacement or re-included line quantity | Entered and confirmed by staff; not derived |
| Correction or replacement | Required, with a reason, for any edit to a line that has awards; a unit change is always a replacement |
| Reference line value | Awarded or offered quantity × quoted rate, on the vendor's GST basis and in the line's unit; shown rounded to the paisa; never a payable amount |
| Headline total | Vendor-stated GST-inclusive total, entered, not calculated |
| Purchase-order first amount | Entered by the reviewer and confirmed, with the awarded scope, against the vendor's document; never calculated |
| Lowest and highest rate | Only among current quotations on the same GST basis, per line |
| Quantity validity | Greater than zero and within the unit's precision |

No figure is converted between units or GST bases, no GST is calculated, and quotation-level charges are not allocated to lines.

### Error and exceptional states (decided)

| Situation | Result |
|---|---|
| Office Team selects, awards, keeps or replaces a selection, or creates a purchase order | Refused |
| Selection or replacement without a reason | Refused naming the reason |
| Quantity not valid for its unit, or not above zero | Refused naming the unit's rule |
| Offered quantity above the BOQ line quantity | Refused |
| Award above the vendor's remaining offer or the line's remaining quantity | Refused showing offered, already awarded, remaining offer and line remainder |
| Award for a line the vendor did not quote | Refused |
| Award, replacement or purchase-order creation on a closed version, or from a closed selection | Refused naming the open version |
| Selection from a quotation revision awaiting a selection decision | Refused until a reviewer keeps or replaces the existing selection |
| Second purchase order from one selection | Refused |
| Purchase order without the entered amount, a vendor confirmation identifying the awarded scope and amount, or the reviewer's confirmation of both | Refused naming what is missing |
| Edit to an issued version | Refused; a new Draft version is created instead |
| Edit to a line with awards without choosing correction or replacement, or without a reason | Refused naming what is missing |
| "Correction, same item" chosen with a changed unit | Refused; a unit change must be a replacement |
| Selection replaced after its purchase order exists | Refused; changes go through VM-007 (DEC-22) |
| Import file with errors | Preview shows each row's errors; nothing saved until corrected or confirmed |

## Success Criteria (provisional)

- **SC-001**: Every comparison shows missing lines, partial offers, extras and GST-basis differences, and never ranks quotations on different GST bases together.
- **SC-002**: Every selection, award and keep-or-replace decision names who decided, when and why.
- **SC-003**: No BOQ quantity is ever awarded more than once, and no vendor is ever awarded more than it offered, across selections, revisions, vendors, versions and concurrent attempts.
- **SC-004**: Every vendor purchase order traces to exactly one selection, its BOQ version, its quotation revision, its awarded quantities and a vendor confirmation of that scope and amount.
- **SC-005**: No issued BOQ version, quotation revision, selection, award or purchase-order handoff is ever changed after it is saved; only Draft versions are edited.
- **SC-006**: For every line on a closed version, committed, selected-not-committed and carried-forward quantities add up to the line quantity.

## Dependencies

- **VM-007**: receives the handoff in VM-008-FR-014. Settles part of DEC-21; the matching VM-007 changes (SYNC-04) were applied on 2026-11-30. Changes after a purchase order exists depend on DEC-22.
- **VM-009**: any GST breakdown or conversion between bases.
- **VM-001**: vendors, projects, roles, history. **VM-002**: milestones referenced by a BOQ. **VM-003**: original BOQ, quotation and vendor-confirmation documents and their retention. **VM-004**: project sections referenced by a BOQ.
- **VM-005**: labels for the states and quantity buckets (SYNC-05).
- **VM-010**: may read BOQ, quotation and award figures for analytics.

## Out of scope

- Sending requests or quotations by any channel; vendor portals or vendor accounts.
- Item libraries, custom units and BOQ templates beyond the one published import template.
- Automatic allocation of discounts, transport or other quotation-level charges to lines.
- Automatic reopening of quantities in closed selections or released by VM-007.
- Converting units, quantities or GST bases.
- Separate approval queues or roles for selections or quotation revisions.
- Automatic document reading, OCR, AI recommendations, price prediction.
- Purchase orders and payments themselves (VM-007), inventory, deliveries, GST calculation.

## Design principles for future specification (not requirements)

- BOQ tables with clear item, quantity, unit and specification columns, in the POC table style.
- Side-by-side comparison with differences, partial offers, missing lines and extras easy to see.
- Each line shows committed, selected-not-committed, carried-forward and remaining quantities at a glance, with new and replacement lines marked.
- Each vendor shows offered, already awarded and remaining offered quantities when awarding.
- Quoted, awarded, selected-not-committed, agreed and committed amounts clearly labelled as different things; only committed is a financial commitment.
- Versions, revisions and decision history visible from each record.
- Use VM-005 status treatments; VM-008 labels are a documentation sync item (SYNC-05).

## Reference only

`docs/StudioFlow — Financial Management & Vendor Costing.md` sections 7, 8 and 18, and `Screenshot 2026-11-19 123103.png`, are proposals and visual reference, not approved rules.

## Technical implementation notes

These are implementation recommendations, not owner decisions.

- BOQ, quotation, selection and award records use their own tables, separate from client quotations.
- Awards, replacements, keep-or-replace decisions, purchase-order creation and version issue on one BOQ are serialised by locking the BOQ while they are saved, so cumulative limits and carry-forward are worked out from one consistent state.
- Closing selections and computing carry-forward happen in the same save as issuing the new version.
- Draft edits are recorded in history; issued records are protected by the restricted application database account.
- History follows the VM-001 framework, ordered oldest first by recorded time, with the recording sequence breaking ties.
- Excel import reuses the preview-and-validate pattern of VM-003 vendor import.
- Invitation status becomes Received when a quotation from that vendor is recorded for that version.
- The scope-and-amount confirmation for the purchase order follows the pattern of VM-006-FR-049.

## Implementation readiness

**Blocked** by VM-008-FR-018, FR-019 and FR-021 (DEC-10 template check, DEC-22, DEC-31), the separation of client and vendor documents of shared types (DEC-29), and PRD FR-19 adoption (DEC-28). The VM-007 changes in SYNC-04 were applied on 2026-11-30. The specification is owner-approved; that approval does not authorise implementation. No plan or tasks are written.
