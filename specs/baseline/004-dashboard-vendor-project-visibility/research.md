# Research: VM-004 Dashboard & Vendor/Project Visibility

## R-01 Figures derived on read

- **Decision**: assignment status, progress, health, overview and directory figures are computed from VM-002 and VM-001 data on each request, using VM-002's shared status and progress functions.
- **Rationale**: the spec forbids storing or redefining them (FR-011, FR-016); one shared function keeps VM-004 equal to VM-002 (SC-004).

## R-02 Dashboard groups

- **Decision**: one query of open milestones on active projects, grouped in code by IST date: Overdue, Due today, Coming soon (1 to 7 days), Upcoming (8 to 30), All (FR-019).

## R-03 Link removal

- **Decision**: in one transaction: end the link, end the vendor's milestone responsibility on that project (VM-002-FR-007), archive its schedules keeping prices and sheets readable, end its section assignments, and record each change in history (FR-003). Works on archived projects (spec Error states).

## R-04 Recent-changes feed

- **Decision**: rename the "recent activity" list to the recent-changes feed (10 entries, FR-026); financial entries carry no amount (VM-006-FR-037). Behaviour unchanged.
