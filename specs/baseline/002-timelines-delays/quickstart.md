# Quickstart: validating VM-002

## Automated checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
```

Tests run on the guarded test database only. The legacy migration is rehearsed on a copy of development data, never on the live development database first.

## Scenarios to see pass

| Scenario | Spec reference | Expected result |
|---|---|---|
| Create a milestone, add tasks, move them | US-01 to US-03 | Status changes recorded with actor and time |
| All tasks Done; reopen one; add a task to a Completed milestone | FR-025 to FR-027 | Completed; back to In Progress; reopens |
| Empty milestone; project with no tasks | FR-003, FR-030 | Not Started, 0% |
| Target date yesterday (IST) and not Completed | FR-033, FR-034 | Overdue with days |
| Milestone with two vendors; schedule each | FR-004, FR-040 | Separate schedules; overlap across projects flagged |
| Remove a vendor's project link | FR-007 | That vendor cleared; others kept; recorded |
| Delay and coordination issue at each level | FR-054 to FR-059 | Kept permanently; corrections are new entries |
| Archived project | FR-010, FR-061 | Readable; changes refused |
| Legacy migration rehearsal | §16.1 | Each SET-13 and DEC-23 rule holds; report lists flagged records; legacy rows unchanged |
| Archive a task; archive a milestone | FR-025, FR-029, FR-030, SET-18, SET-19 | Excluded from milestone status, milestone progress and project progress; still readable with history |
| Archive every task of an active milestone | FR-003, FR-025, SET-19 | Milestone shows Not Started, 0%; the automatic status change is recorded |
| Change a milestone's target date and responsibility; edit a task | FR-062 | Each change in history with actor, time, old and new values |
| Board: move a task by keyboard and by touch; a failed move; all tasks Done | VM-005-FR-028, FR-034 to FR-037 (SET-17) | Works with visible focus; card returns with a message; "All tasks done" without status change |

Contract: [contracts/http-api.md](contracts/http-api.md). Data: [data-model.md](data-model.md).
