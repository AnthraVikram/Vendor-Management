# Quickstart: validating VM-006

## Automated checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
```

The restricted account is created and tested only on the guarded test database.

## Scenarios to see pass

| Scenario | Spec reference | Expected result |
|---|---|---|
| Existing advances before and after | US-1, SC-004 | Values, authors, times and totals identical |
| Each calculation case | Calculations | Exact to the paisa |
| Every permission cell, allowed and refused | Roles and permissions | Matches the table |
| Approve a revision without, with a mismatched, and with a confirmed document amount | FR-022, FR-049 | Refused, refused, saved with the confirmation in history |
| Verify a purchase order, and reviewer entry verified on entry with its document supplied in the same request | FR-027, FR-049 | Confirmation required in both; on entry the document is attached and confirmed in one transaction, or nothing is saved |
| Approve a revision with the Quotation document supplied with the approval | FR-022, FR-049, Edge cases | Attached, confirmed and approved together |
| Newer approval while an order is Submitted | FR-031 | Order stays Submitted, cannot be verified, listed under "Needs closing" |
| Receipts before any approval | FR-034 | Counted; balance "Not available"; no overpayment warning |
| Future-dated receipt of each type at the IST boundary | FR-013 | Refused |
| Application database account tries update or delete on each protected table | FR-047 | Refused; every workflow still works |
| Role rights compared with the allowlist (research R-02) | FR-047 | Exactly the allowlisted tables are updatable; any other table is refused |

Contract: [contracts/http-api.md](contracts/http-api.md).
