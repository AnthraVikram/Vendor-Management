# Proposed amendments

Wording for the owner's review. Proposals A and B have not been applied as written; proposal C was approved and applied in its own wording. Status on 2026-12-01 (current governing versions: PRD v1.3, Constitution v2.2.1):

| Proposal | Status |
|---|---|
| A. PRD FR-18 to FR-21 | **Not adopted; open under DEC-28.** PRD sections 6.3 and 8 and Appendix C (current version 1.3) state that the deferred modules have no adopted requirements. Not approved requirements or implementation scope |
| B. Constitution documentation-baseline pull request | **Covered by Constitution v2.1.0** (Principle I and Delivery Gates). No further amendment is needed; the approach was decided under DEC-18 on 2026-12-01: a separate documentation-only baseline change |
| C. Constitution Principle II: browser test tool | **Approved and applied 2026-11-30 (SET-16, DEC-19).** Constitution v2.2.0 Principle II lists Playwright for development and CI only, and PRD v1.2 section 12 has the matching note (both unchanged in the current Constitution v2.2.1 and PRD v1.3); manual visual and accessibility reviews remain required. The section C text below is the original proposal, kept for the record |

Sync item SYNC-03 in the decisions log applies to proposal A only if it is adopted.

## A. PRD section 8: FR-18 to FR-21

**Why the current text is not enough**: the constitution requires every spec to list its requirement IDs. FR-01 to FR-17 do not cover modules 007, 008 and 009, and cover only the existing summaries of 010.

**When needed**: before any of 007 to 010 is planned. Not needed for the pilot.

**Text to add after FR-17**:

> - **FR-18 – Vendor financial management (deferred):** Authorized staff can record vendor purchase orders, costs and payments, and view vendor balances and history, separately from client financial records.
> - **FR-19 – BOQ management and comparison (deferred):** Authorized staff can record bills of quantities and vendor quotations, and compare quotations before a deliberate selection.
> - **FR-20 – GST and financial compliance (deferred):** Authorized staff can maintain GST-related information, approved tax calculations and classifications, and compliance reports. Tax filing is excluded.
> - **FR-21 – Cross-project analytics (deferred):** Authorized staff can view firm-wide operational and financial summaries, trends and comparisons beyond FR-15, with drill-down to the underlying records.
>
> FR-18 to FR-21 are not part of the pilot. Each requires resolved business rules and an approved specification before implementation.

**Effect**: gives each deferred module an ID. It approves no rule, figure, permission or delivery date.

## B. Constitution Delivery Gates: documentation baseline

**Why the current text is not enough**: Principle I allows one feature per branch and pull request, and `converge` must pass before any pull request opens. Documentation for several unbuilt modules cannot pass it.

**When needed**: only if the baseline gets its own pull request (DEC-18).

**Text to add at the end of Delivery Gates**:

> A documentation-only pull request may establish several specifications, plans and task lists together, as an exception to the one-feature rule in Principle I. The `converge` gate applies to the pull requests that implement them.

## C. Constitution Principle II: browser test tool

**Why the current text is not enough**: the tool list is fixed and has no browser test tool, while Principle V requires an automated test for every acceptance scenario, including layout and visual ones.

**When needed**: before module 005 is implemented (DEC-19).

**Text to change**: "Vitest, Supertest, ESLint, and Prettier" becomes

> Vitest, Supertest, Playwright (development and CI only), ESLint, and Prettier

A matching note in PRD section 12 would be required by the constitution's Governance section.
