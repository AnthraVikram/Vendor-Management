# Data model: VM-006

Existing client finance tables are unchanged (quotations, revisions, status changes, approvals, purchase orders, decisions, cancellations, receipt decisions, client advances and reversals, financial attachments and removals). All are append-only (FR-004).

## DocumentAmountConfirmation (new, append-only)

`client_approval_id` or `client_purchase_order_id` (exactly one; linked to the purchase order itself so both verification and verified-on-entry orders are covered, as the order stores `VERIFIED_ON_ENTRY` without a decision row), `financial_attachment_id` (the document checked; when the document is supplied with the request, the attachment is created in the same transaction), `document_type` (QUOTATION or PURCHASE_ORDER), `confirmed_amount` (`DECIMAL(15,2)`, INR), reviewer and time (audit columns). Saved in the same transaction as the approval or verification; never changed (FR-049). Protected by the restricted account (FR-047).

## Derived (not stored)

| Value | Rule |
|---|---|
| Approved client amount, verified receipts, outstanding, overpaid, net advances | Spec Calculations |
| "Matches superseded approval (revision n)" label and "Needs closing" list | FR-031 |
| Awaiting verification list | FR-045 |

## Database access (FR-047)

The running application's role has update or delete rights only on the explicit allowlist in [research.md](research.md) R-02; everything else, including the financial tables, the confirmation table, attachment records and history entries, is default-deny.
