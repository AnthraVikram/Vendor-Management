# HTTP API contract: VM-006

JSON over `/api`; active session required; actions allowed only as the spec's permissions table states (FR-001).

| Area | Change |
|---|---|
| Quotation approval | Changed: requires the Quotation document, either `attachmentId` (already attached) or `documentId` (supplied with the approval and attached in the same transaction), and `amountConfirmed: true`; a stated mismatch is refused (FR-022, FR-049) |
| Purchase-order verification, and reviewer entry verified on entry | Changed: requires the Purchase order document, either `attachmentId` or `documentId` (attached in the same transaction, as on entry), and `amountConfirmed: true` (FR-027, FR-049) |
| Project client finance view | Changed: adds the "Needs closing: approval superseded" list; Submitted orders on a superseded approval leave "Awaiting verification" (FR-031, FR-045) |
| Receipts, reversals, withdrawals, cancellations, attachments, history | Unchanged |

Errors keep the existing shape and name the missing document or the mismatch.
