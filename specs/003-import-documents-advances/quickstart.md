# Quickstart: validating VM-003

## Automated checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
```

## Scenarios to see pass

| Scenario | Spec reference | Expected result |
|---|---|---|
| Import a valid 1,000-row file; confirm twice | US-1, FR-005, FR-006 | Every row accounted for; second confirmation returns the first summary |
| Possible duplicate by phone, alternate phone, archived vendor | FR-004, FR-011 | Skipped unless selected; GSTIN match refused |
| Another user's or a 31-minute-old preview | FR-006, FR-007 | Refused; no rows shown |
| Upload each accepted type with mismatched content | FR-013 | Refused with a reason |
| Signed-out document request | FR-014 | Refused |
| Archive a document attached to a financial record | FR-016 | Still attached and openable |
| Office Team uses the older advance-only route | FR-018 | Refused; receipt entry works |
| Complete, reopen, complete a project; created as Completed; unknown date | FR-025 | Retention start follows the current completion date; not started when unknown |
| Look for any delete route | FR-024 | None exists |

Contract: [contracts/http-api.md](contracts/http-api.md).
