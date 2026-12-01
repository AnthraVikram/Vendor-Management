# Quickstart: validating VM-004

## Automated checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
```

## Scenarios to see pass

| Scenario | Spec reference | Expected result |
|---|---|---|
| Each assignment-status case (none, overdue, all completed, mixed, not started, Firm team only, archived milestone, several vendors) | FR-011 | One status, same on vendor and project pages |
| Dashboard groups at IST midnight; undated milestones | FR-019 | Correct group; undated only in All |
| Filter by vendor on a multi-vendor milestone | FR-020 | Milestone matches |
| Project with standalone tasks; with no tasks | FR-016 | VM-002 figure; 0% with none |
| Remove a link on an active and an archived project | FR-003, FR-004 | Responsibility cleared, schedules archived, section assignments ended, all recorded |
| Money tiles for Submitted, Rejected, Withdrawn, reversed and verified advances | FR-025 | Only verified, unreversed counted; withheld where VM-006 refuses |
| Attention list with Delayed projects, Ongoing projects with overdue milestones, and a Completed project | FR-022 | Each listed once with every reason; Delayed first, then most overdue milestones; Completed excluded |
| Business overview counts | FR-023 | Exactly the four counts, each opening its list; "In progress" means above 0% and below 100% |
| Count tiles across every project status and archived projects | FR-024 | Each project counted in exactly one of the five project tiles; no count twice |
| Project progress list, recently updated projects and the recent-changes feed | FR-026 | Up to 10, 5 and 10 entries; financial entries carry no amount |
| Every dashboard number opened | SC-001 | The list has that many records |
| No task date or missing-update anywhere | FR-032 | Absent |

Contract: [contracts/http-api.md](contracts/http-api.md).
