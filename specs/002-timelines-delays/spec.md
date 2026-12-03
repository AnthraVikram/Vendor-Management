# Feature Specification 002 — Timelines & Delays

**Product:** Vendor Management System (VM System)  
**Client:** ICON Design Consultants  
**Module:** VM-002  
**Phase:** Pilot  
**Version:** 1.0  
**Status:** APPROVED — PRODUCT OWNER  
**Approval authority:** Product Owner, ICON Design Consultants  
**Feature directory:** `specs/002-timelines-delays`  
**PRD coverage:** FR-06, FR-07, FR-08.

---

# 1. Purpose

This module manages project milestones, tasks, progress tracking, delays, coordination issues, vendor work schedules and milestone-level costing.

The main project work-management experience will be a visual, Jira-inspired Kanban board.

Each project will have:
- Milestones representing important project checkpoints.
- Tasks grouped under milestones.
- Optional standalone tasks that do not belong to a milestone.
- Three task progress statuses: Not Started, In Progress and Done.
- Automatic milestone progress and status calculation.
- An overall project progress indicator.
- Milestone target dates and overdue indicators.
- Vendor assignments and work schedules at milestone level.
- Permanent records of progress updates, delays and coordination issues.

The system is used by ICON's internal staff during the pilot. Vendors do not log in or update tasks themselves.

## Clarifications

### Session 2026-12-02

- Q: Must the screens of this module look like the uploaded POC screenshots? → A: Yes, exactly. Every screen this module adds or changes follows VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043: it matches its screenshot in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) at the screenshot's width, has no dead space and fits the screen, and a screen without a screenshot is approved by the Product Owner as a mock-up before it is built.

# 2. Scope and ownership

## 2.1 In scope

1. Project milestones and their target dates.
2. Tasks grouped under milestones.
3. Standalone project tasks.
4. Three-column Kanban board with drag-and-drop.
5. Alternative list/timeline view.
6. Automatic milestone status and progress.
7. Overall project progress.
8. Milestone overdue indicators.
9. Milestone-level vendor assignments, including multiple vendors.
10. Vendor work schedules at milestone level.
11. Schedule overlap detection.
12. Vendor-specific milestone pricing and costing sheets.
13. Project-, milestone- and task-level delay records.
14. Project-, milestone- and task-level coordination issues.
15. Permanent progress and audit history.

## 2.2 Owned by other modules

| Area | Owner |
|---|---|
| Staff identity, roles, authentication, vendor/project master records and shared history framework | VM-001 |
| Vendor-project links, project sections and section assignments, operational dashboards and visibility (milestone-level vendor responsibility stays with this module) | VM-004 |
| Application shell, visual design, navigation, responsive layout, forms and accessibility | VM-005 |
| Client financial management | VM-006 |
| Vendor quotations and comparison (future/deferred) | VM-008 |
| Vendor purchase orders, commitments and payments (future/deferred) | VM-007 |
| GST and tax compliance (future/deferred) | VM-009 |
| New cross-project analytics (future/deferred) | VM-010 |

This module owns the underlying milestone, task, progress, delay, coordination and scheduling data. VM-004 may consume this information for operational dashboards.

# 3. Approved product decisions

All decisions in this section have been reviewed and approved by the Product Owner.

## 3.1 Internal team and vendor responsibility

The pilot is an internal staff application.

The three approved roles are:
- ADMINISTRATOR
- OFFICE_TEAM
- ACCOUNTANT

The term **Firm team** means the collective ICON office team: any Administrator, Office Team member or Accountant.

It is not a separate application role.

Vendor responsibility is assigned at milestone level, not individual task level.

A milestone may have:
- One responsible vendor.
- Multiple responsible vendors.
- Firm team responsibility.
- No assigned responsible party.

Multiple vendors may be associated with the same milestone.

Vendor assignment does not grant vendors application access.

Tasks under a milestone inherit the milestone's responsibility information for display. Standalone tasks are internal office-team tasks and cannot be assigned directly to vendors.

## 3.2 Milestones and tasks

A milestone represents a significant project checkpoint.

A task represents an individual piece of work needed to achieve a milestone.

Example:

**Project: Apartment Interior — 3BHK**

**Milestone 1: Civil Work Completed**
- Complete demolition
- Finish plumbing
- Complete wall plastering
- Complete site preparation

**Milestone 2: Kitchen Installation Completed**
- Finalise kitchen measurements
- Manufacture cabinets
- Install cabinets

Tasks are grouped under milestones by default.

A task may also exist directly under a project as a standalone task.

A milestone may be created without any tasks.

## 3.3 Task statuses

Every task has exactly one of the following statuses:

1. Not Started
2. In Progress
3. Done

New tasks start as Not Started.

Staff update task status by dragging and dropping task cards between the three Kanban columns, or by using an equivalent status control in the alternative view.

Every status change creates a permanent progress-history entry.

Incorrect status changes are corrected by making another update. Earlier updates are never edited or deleted.

## 3.4 Automatic milestone status

Milestone status is derived from the statuses of its non-archived tasks. Archived tasks are excluded; a milestone whose tasks are all archived follows the empty-milestone rule: Not Started, 0% (SET-19, Product Owner decision of 2026-12-01). Archived tasks stay readable with their history.

| Task situation | Milestone status |
|---|---|
| Milestone has no tasks | Not Started |
| All tasks are Not Started | Not Started |
| At least one task is In Progress, and not all tasks are Done | In Progress |
| At least one task is Done, but other tasks are not Done and none are In Progress | In Progress |
| All tasks are Done, with at least one task present | Completed |

A milestone must never become Completed while it has no tasks.

The milestone automatically changes status as task statuses change.

Examples:
- First task moves to In Progress: milestone becomes In Progress.
- All tasks become Done: milestone becomes Completed.
- A task is reopened: milestone returns to In Progress, or Not Started if all its tasks are Not Started.
- A new task is added to a Completed milestone: milestone automatically reopens based on the new task statuses.

No separate manual milestone-completion confirmation is required.

## 3.5 Progress calculation

Each milestone has a simple progress bar.

**Milestone progress:**

Completed tasks ÷ Total tasks × 100

Example:
- 2 completed tasks out of 5 = 40%.
- 4 completed tasks out of 4 = 100%.
- 0 tasks = 0%.

The overall project progress bar is calculated using all project tasks, including tasks under milestones and standalone tasks.

**Overall project progress:**

Completed project tasks ÷ Total project tasks × 100

Each task has equal weight.

Archived tasks, and tasks under an archived milestone, are not counted in milestone or project progress (SET-18, SET-19, Product Owner decisions of 2026-12-01).

No manual percentage entry is required.

A project with no tasks displays 0% rather than 100%.

Progress values are calculated from task status. They are not independently editable.

## 3.6 Dates and overdue behaviour

Only milestones have target dates.

Individual tasks do not have planned dates or deadlines.

This is intentional: staff should not have to enter and maintain dates for every small activity.

A milestone target date represents the expected date for achieving that project checkpoint.

A milestone is Overdue when:
- Its target date is before the current date in India Standard Time; and
- Its status is not Completed.

The system displays the number of days overdue.

No task-level overdue or missing-update indicators are required.

When a milestone is overdue, staff can open it and identify its incomplete tasks.

## 3.7 Kanban board

The Kanban board is the main work-management view immediately after a staff member opens a project.

The board uses three status columns:
- Not Started
- In Progress
- Done

Milestones appear as separate horizontal sections. Each milestone section contains its own three status columns.

*Amended by SET-29 (2026-12-02): milestones appear as cards in Not Started, In Progress and Completed columns by derived status; tasks expand within the card (see the note under VM-002-FR-024).*

Tasks belonging to a milestone appear in the relevant column within that milestone section.

Standalone tasks appear in a separate section called **Standalone Tasks**, with the same three status columns.

Staff can drag and drop tasks between status columns.

Dragging a task updates its status and records the change in history.

The board must remain usable for projects with many milestones and tasks. Collapsible milestone sections and task counts should reduce visual clutter.

Completed milestones may be collapsed by default to keep the board tidy.

A separate List/Timeline view remains available.

## 3.8 Vendor assignments and scheduling

Vendor responsibility is assigned at milestone level.

A milestone may have multiple assigned vendors.

Only vendors already linked to the project may be assigned.

Each assigned vendor may have one or more work schedule entries against the milestone.

A schedule records:
- Vendor.
- Milestone.
- Work task/description.
- Work date.
- Start time.
- End time.
- Team size.

Schedules are separate from task progress and do not automatically change task status.

A vendor may have overlapping schedules. The system saves the schedule but clearly flags the overlap.

The same vendor's schedules are checked across all projects.

## 3.9 Milestone pricing and costing sheets

Each vendor's milestone schedule may have either:
- A fixed price in INR; or
- A costing sheet upload (spreadsheet or PDF, maximum 10 MB).

The fixed price and costing sheet cannot be active together for the same vendor schedule.

Pricing belongs to the vendor's milestone schedule. It must not be copied into the vendor's indicative rates or vendor-project link.

Earlier prices and files remain readable in history when replaced or cleared.

Only signed-in staff may access costing sheets.

These records do not constitute vendor purchase orders or payment records. Those belong to future VM-007.

## 3.10 Delays and coordination issues

Staff can record delays at:
- Project level.
- Milestone level.
- Task level.

Staff can record coordination issues at:
- Project level.
- Milestone level.
- Task level.

Both types of record are permanent and retain the author and timestamp.

Coordination issues may optionally name related vendors.

Neither delay nor coordination records automatically create vendor notes.

# 4. Roles and permissions

| Action | Administrator | Office Team | Accountant |
|---|---|---|---|
| View project milestones and tasks | Yes | Yes | Yes |
| Create/edit/archive/restore milestones | Yes | Yes | Yes |
| Create/edit/archive/restore tasks | Yes | Yes | Yes |
| Drag tasks between Kanban columns | Yes | Yes | Yes |
| View progress and history | Yes | Yes | Yes |
| Record delays | Yes | Yes | Yes |
| Record coordination issues | Yes | Yes | Yes |
| Assign vendors to milestones | Yes | Yes | Yes |
| Create/edit vendor schedules | Yes | Yes | Yes |
| Record milestone vendor pricing | Yes | Yes | Yes |
| Upload and view costing sheets | Yes | Yes | Yes |

All permissions are enforced server-side.

No vendor or client account is introduced.

# 5. User stories and acceptance scenarios

## US-01 — Create and organise project milestones (Priority P1)

As a staff member, I want to divide a project into milestones so that major project checkpoints are easy to plan and track.

Acceptance scenarios:

1. Given an active project, when a milestone is created with a name, then it appears in the project's Kanban board.
2. A milestone may have a target date, description and responsible party.
3. A milestone may be created without tasks.
4. An empty milestone remains Not Started with 0% progress.
5. A milestone can be edited, archived and restored.
6. Archived milestones remain readable and cannot be changed until restored.
7. A milestone can have one or multiple responsible vendors.
8. Only vendors linked to the project may be assigned.

## US-02 — Create and manage tasks (Priority P1)

As a staff member, I want to create tasks under milestones so that work can be broken into manageable pieces.

Acceptance scenarios:

1. Given a milestone, when a task is added, then it appears under that milestone.
2. A task starts with status Not Started.
3. A task may be created directly under the project without a milestone.
4. Standalone tasks appear under the Standalone Tasks section.
5. Tasks have no individual planned dates or deadlines.
6. Tasks under a milestone display the milestone's responsible party/vendor information.
7. Standalone tasks are internal office-team tasks and cannot be assigned to vendors directly.
8. Tasks can be edited, archived and restored.
9. Archived tasks remain readable and are not deleted.

## US-03 — Manage progress through Kanban (Priority P1)

As a staff member, I want to move tasks between visual status columns so that progress can be updated quickly.

*Scenarios 2 to 4 amended by SET-29 and SET-30 (2026-12-02): the board columns hold milestone cards by derived status; tasks expand within their milestone card and move between its Not Started, In Progress and Done groups by drag-and-drop or a Move menu; milestone cards cannot be dragged.*

Acceptance scenarios:

1. The project opens with the Kanban board as its main work-management view.
2. The board has Not Started, In Progress and Done columns.
3. Each milestone appears as a horizontal section containing its own three columns.
4. Tasks appear in the column matching their current status.
5. Staff can drag a task from one column to another.
6. A successful drag-and-drop updates the task status.
7. Each status change creates a permanent history record with actor and timestamp.
8. A failed update leaves the task in its previous status and gives the staff member a clear message.
9. An equivalent status-change control is available for accessibility and where drag-and-drop is not practical.
10. The board provides a separate Standalone Tasks section.
11. Milestone groups can be collapsed and expanded.
12. The board remains usable for projects with many milestones and tasks.

## US-04 — Calculate milestone progress automatically (Priority P1)

As a staff member, I want each milestone to show its progress so that I can understand how close it is to completion.

Acceptance scenarios:

1. A milestone with no tasks displays 0% and Not Started.
2. A milestone with 2 Done tasks out of 5 displays 40%.
3. A milestone with all tasks Done displays 100% and Completed.
4. When the first task moves to In Progress, the milestone automatically becomes In Progress.
5. When all tasks are Done, the milestone automatically becomes Completed.
6. If a task is reopened, the milestone automatically returns to the appropriate derived status.
7. If a new task is added to a Completed milestone, it reopens automatically.
8. No separate manual milestone-completion action is required.
9. Every automatic milestone status change is recorded with its triggering event.

## US-05 — View overall project progress (Priority P1)

As a staff member, I want an overall project progress bar so that I can quickly understand how much project work is complete.

Acceptance scenarios:

1. The project shows an overall progress percentage.
2. The percentage is based on completed tasks divided by all project tasks.
3. Tasks under milestones and standalone tasks are both included.
4. Each task counts equally.
5. A project with no tasks displays 0%.
6. The progress bar updates automatically when task statuses change.
7. Staff cannot enter or edit the percentage manually.

## US-06 — Track milestone target dates and overdue milestones (Priority P1)

As a staff member, I want milestones to have target dates so that the team can identify delayed project checkpoints.

Acceptance scenarios:

1. A milestone may have a target date.
2. No individual task date is required.
3. When the target date passes and the milestone is not Completed, it is flagged Overdue.
4. The system shows the number of days overdue.
5. When the milestone becomes Completed, the overdue flag disappears.
6. All date calculations use India Standard Time.
7. No task-level overdue or missing-update flags are shown.
8. Staff can inspect incomplete tasks inside an overdue milestone.

## US-07 — View milestones in an alternative list/timeline view (Priority P2)

As a staff member, I want a list/timeline alternative to the Kanban board so that I can review milestone names and target dates in chronological order.

Acceptance scenarios:

1. Staff can switch between Kanban and List/Timeline views.
2. The list shows milestone names, status, target date, progress and responsible vendors.
3. Milestones are ordered by target date, with undated milestones after dated milestones.
4. The list remains readable for archived milestones.
5. Changing views does not create duplicate records or change task progress.

## US-08 — Assign vendors to milestones (Priority P2)

As a staff member, I want to assign one or more vendors to a milestone so that responsibility for the checkpoint is clear.

Acceptance scenarios:

1. A milestone can have one or multiple linked vendors.
2. Staff can add and remove assigned vendors.
3. A vendor not linked to the project cannot be assigned.
4. Tasks under the milestone display the milestone's vendor associations.
5. A vendor archived after assignment remains visible with an archived marker.
6. If a vendor's project link is removed, that vendor is removed from affected milestone assignments, while other assigned vendors remain.
7. The change is recorded in history.
8. Removing a vendor does not delete the milestone, tasks, schedules or history.

## US-09 — Schedule vendor work at milestone level (Priority P2)

As a staff member, I want to schedule vendor work against a milestone so that the team can identify availability clashes.

Acceptance scenarios:

1. Given an active project and linked active vendor, when staff enter a milestone work schedule, then it can be saved.
2. A milestone with multiple vendors can have separate schedule entries for each vendor.
3. A schedule records task/work description, date, start time, end time and team size.
4. The end time must be after the start time.
5. Team size must be a positive whole number.
6. A same-vendor, same-date overlap on any project is flagged.
7. Overlapping schedules are saved rather than automatically refused.
8. Schedules that touch exactly at the start/end boundary are not considered overlapping.
9. Different vendors do not conflict with each other.
10. Schedules remain separate from task status and progress.

## US-10 — Record vendor milestone pricing (Priority P3)

As a staff member, I want to record the price or costing sheet for a vendor's scheduled milestone work.

Acceptance scenarios:

1. A vendor's milestone schedule may have one fixed price or one costing sheet.
2. Both cannot be active together.
3. A fixed price is in INR, zero or more, with up to two decimal places.
4. A costing sheet must be a spreadsheet or PDF of at most 10 MB.
5. The system validates file type, size and actual file content.
6. Replacing or clearing a price or file retains the earlier value/file with person and date.
7. Only signed-in staff can open costing sheets.
8. Pricing is not copied to vendor indicative rates or vendor-project links.
9. These records do not create vendor purchase orders or payment records.

## US-11 — Record delays (Priority P2)

As a staff member, I want to record delays at project, milestone or task level so that the reason for slippage is preserved.

Acceptance scenarios:

1. A delay can be recorded against a project.
2. A delay can be recorded against a milestone.
3. A delay can be recorded against a task.
4. A delay record requires a reason/description.
5. A delay stores author and timestamp.
6. A delay cannot be edited or deleted.
7. A correction must be recorded as a new entry.
8. The system does not require a delay category, manual day count or revised date.

## US-12 — Record coordination issues (Priority P2)

As a staff member, I want to record coordination issues so that conflicts between work, teams and vendors can be understood later.

Acceptance scenarios:

1. A coordination issue can be recorded at project level.
2. It can be recorded at milestone level.
3. It can be recorded at task level.
4. It requires a description.
5. It may optionally identify one or more related vendors.
6. It stores author and timestamp.
7. It cannot be edited or deleted.
8. Recording an issue does not automatically create a note in any vendor profile.

# 6. Functional requirements

## 6.1 Milestones

- **VM-002-FR-001 — Milestone lifecycle:** Active staff of every role MUST be able to create, view, edit, archive and restore milestones on an active project.
- **VM-002-FR-002 — Milestone fields:** A milestone MUST have a name and project. It MAY have a description, target date and responsible party.
- **VM-002-FR-003 — Empty milestones:** A milestone MUST be allowed to exist without tasks. An empty milestone MUST display Not Started and 0% progress and MUST NOT be automatically marked Completed.
- **VM-002-FR-004 — Milestone responsibility:** A milestone MUST support Firm team responsibility, no responsible party, or one or multiple responsible vendors. The Firm team means all three internal roles.
- **VM-002-FR-005 — Vendor eligibility:** A responsible vendor MUST be linked to the milestone's project when assigned.
- **VM-002-FR-006 — Vendor archive behaviour:** If an assigned vendor is later archived, the milestone MUST retain and display the vendor association with an archived marker.
- **VM-002-FR-007 — Vendor link removal:** If a vendor's project link is removed, that vendor MUST be removed from affected milestone assignments. Other vendor assignments MUST remain. The change MUST be recorded with actor and time. This clearing operation MUST also be supported when the project is archived.
- **VM-002-FR-008 — Milestone dates:** A milestone MAY have a target date. Dates MUST be interpreted using India Standard Time. Tasks MUST NOT require individual planned dates or deadlines.
- **VM-002-FR-009 — Milestone archive:** Archived milestones MUST remain readable and restorable. Ordinary changes to an archived milestone MUST be refused until restored.
- **VM-002-FR-010 — Archived project:** On an archived project, milestone and task records MUST remain readable. Ordinary changes MUST be refused until the project is restored.

## 6.2 Tasks and progress

- **VM-002-FR-011 — Task lifecycle:** Staff MUST be able to create, view, edit, archive and restore tasks under a milestone or directly under a project.
- **VM-002-FR-012 — Task fields:** A task MUST have a name and project, and MAY have a description. It MUST have exactly one status: Not Started, In Progress or Done.
- **VM-002-FR-013 — Default task status:** A new task MUST start as Not Started.
- **VM-002-FR-014 — Task grouping:** A task MAY belong to one milestone. A task without a milestone MUST be treated as a standalone project task.
- **VM-002-FR-015 — Task responsibility:** Tasks under a milestone MUST display the milestone's responsibility/vendor associations. Staff MUST NOT assign vendors directly to individual tasks. Standalone tasks MUST be internal office-team tasks and MUST NOT have direct vendor assignments.
- **VM-002-FR-016 — Task status updates:** Changing task status MUST create a permanent progress update containing the previous status, new status, actor and timestamp.
- **VM-002-FR-017 — Progress history:** Progress updates MUST NOT be edited or deleted. An incorrect update MUST be corrected by creating another update.
- **VM-002-FR-018 — Kanban board:** The project MUST open with the Kanban board as its main work-management view.
- **VM-002-FR-019 — Kanban columns:** The board MUST provide three task-status columns: Not Started, In Progress and Done.
- **VM-002-FR-020 — Milestone sections:** Each milestone MUST appear as a horizontal section containing its own three status columns. Tasks MUST appear under the column matching their current status.
- **VM-002-FR-021 — Standalone task section:** Standalone tasks MUST appear in a separate Standalone Tasks section with the same three status columns.
- **VM-002-FR-022 — Drag-and-drop:** Staff MUST be able to move task cards between status columns using drag-and-drop. A successful move MUST update the task status and create a permanent progress update.
- **VM-002-FR-023 — Alternative status control:** An accessible alternative to drag-and-drop MUST be available for changing task status.
- **VM-002-FR-024 — Board organisation:** Milestone sections MUST be collapsible and expandable. Task counts and milestone progress MUST remain visible when a section is collapsed. Completed milestones MAY be collapsed by default.
- **Amended by SET-29 (2026-12-02):** the Board view shows each milestone as a card in a Not Started, In Progress or Completed column by its derived status, with its tasks expanding within the card; this replaces the milestone-section layout in FR-019 to FR-021 and FR-024. Task status changes, drag-and-drop (FR-022), the accessible alternative (FR-023) and permanent history are unchanged. The final wording for task movement inside a card and for standalone tasks follows the approved T035 board mock-ups.
- **Amended by SET-30 (2026-12-02), final:** an expanded milestone card groups its tasks as Not Started, In Progress and Done; tasks move between the groups by drag-and-drop (FR-022) or a Move menu (FR-023), each move creating a permanent, append-only history record. Milestone cards cannot be dragged; their column is the derived milestone status (FR-025). Standalone tasks (FR-021) sit in a separate card below the three columns, with three status lanes, visually distinct from milestone cards. The read-only "Earlier timeline records" section appears, collapsed by default, on both the Board and the List and timeline view (SET-28). No Group by or full-screen controls.
- **VM-002-FR-025 — Milestone status calculation:** Milestone status MUST be derived from its non-archived tasks; archived tasks are excluded (SET-19):
  - No tasks, or no remaining non-archived tasks: Not Started (and 0% under VM-002-FR-029).
  - All tasks Not Started: Not Started.
  - Any task In Progress, with at least one task not Done: In Progress.
  - Some tasks Done and others Not Started, with none In Progress: In Progress.
  - All tasks Done, with at least one task present: Completed.
- **VM-002-FR-026 — Automatic milestone updates:** A milestone MUST update automatically when its task set or task statuses change. No separate manual completion action is required.
- **VM-002-FR-027 — Milestone reopening:** Reopening a Done task or adding a new incomplete task to a Completed milestone MUST automatically reopen the milestone according to the derived status rules.
- **VM-002-FR-028 — Automatic milestone history:** Every automatic milestone status change MUST be recorded with timestamp, triggering task/event and actor where applicable. The record MUST distinguish an automatic status change from a direct staff action.
- **VM-002-FR-029 — Milestone progress:** Each milestone MUST display a progress bar calculated as Done tasks divided by total tasks, multiplied by 100, counting non-archived tasks only (SET-18, SET-19). An empty milestone MUST display 0%.
- **VM-002-FR-030 — Project progress:** The project MUST display an overall progress bar calculated as all Done project tasks divided by all project tasks, including standalone tasks, multiplied by 100. Each task counts equally. Archived tasks, and tasks under an archived milestone, are excluded (SET-18, SET-19). A project with no tasks MUST display 0%.
- **VM-002-FR-031 — No manual percentage:** Staff MUST NOT enter or edit milestone or project progress percentages manually.
- **VM-002-FR-032 — List/Timeline view:** A separate List/Timeline view MUST be available. It MUST show milestones, target dates, status, progress and responsible vendors. Dated milestones MUST be ordered by target date, with undated milestones after dated milestones.

## 6.3 Overdue indicators

- **VM-002-FR-033 — Overdue milestone:** A milestone with a target date before the current IST date and a status other than Completed MUST be flagged Overdue.
- **VM-002-FR-034 — Overdue duration:** The system MUST display the number of calendar days past the milestone target date.
- **VM-002-FR-035 — Completed milestone:** A Completed milestone MUST NOT be flagged Overdue.
- **VM-002-FR-036 — No task overdue flags:** Tasks MUST NOT have individual overdue or missing-update indicators.
- **VM-002-FR-037 — Overdue inspection:** Staff MUST be able to open an overdue milestone and see its incomplete tasks.
- **VM-002-FR-038 — Independent calculation:** Overdue status MUST be calculated when displayed, using IST, and MUST NOT be manually set by staff.

## 6.4 Vendor scheduling

- **VM-002-FR-039 — Milestone vendor schedules:** Staff MUST be able to schedule work for an active vendor linked to an active project against a milestone.
- **VM-002-FR-040 — Multiple vendors:** A milestone with multiple assigned vendors MUST support separate schedules for each vendor.
- **VM-002-FR-041 — Schedule information:** Each schedule MUST contain a vendor, milestone, work description/task, work date, start time, end time and team size.
- **VM-002-FR-042 — Schedule validation:** A schedule with a missing work description or date, an end time not after the start time, or a team size that is not a positive whole number MUST be refused.
- **VM-002-FR-043 — Schedule overlap:** A same-vendor, same-date time overlap across any projects MUST be flagged and still saved. Touching times MUST NOT count as overlap. Different vendors MUST NOT conflict.
- **VM-002-FR-044 — Schedule independence:** A vendor schedule MUST remain independent of task progress and MUST NOT automatically change task status.
- **VM-002-FR-045 — Schedule history:** Schedule creation and changes MUST be recorded with actor and timestamp. Previous schedule values MUST remain traceable.

## 6.5 Pricing and costing sheets

- **VM-002-FR-046 — Schedule pricing ownership:** Pricing MUST belong to one vendor's milestone schedule. It MUST NOT be copied to the vendor record or vendor-project link.
- **VM-002-FR-047 — Fixed price:** A schedule MAY have one fixed price in INR, zero or more, with at most two decimal places.
- **VM-002-FR-048 — Costing sheet:** A schedule MAY have one costing sheet in spreadsheet or PDF format, at most 10 MB.
- **VM-002-FR-049 — Price/file exclusivity:** A schedule MUST NOT have a fixed price and costing sheet active together. One MUST be cleared before the other is added.
- **VM-002-FR-050 — Historical pricing:** Replacing, changing or clearing a price or costing sheet MUST retain the earlier amount or file with actor and timestamp.
- **VM-002-FR-051 — File validation:** Costing sheets MUST be validated by actual file content as well as extension and size. A file whose content does not match its declared type MUST be refused.
- **VM-002-FR-052 — File access:** Costing sheets MUST be accessible only to authenticated staff and MUST NOT have public addresses.
- **VM-002-FR-053 — Financial boundary:** Milestone schedule pricing MUST NOT create vendor purchase orders, invoices, payment records or client financial entries. Those belong to their owning modules.

## 6.6 Delays and coordination issues

- **VM-002-FR-054 — Delay records:** Staff MUST be able to record a delay against a project, milestone or task.
- **VM-002-FR-055 — Delay information:** A delay MUST contain a reason/description, author and timestamp. It MUST NOT require a category, manual day count or revised date.
- **VM-002-FR-056 — Delay immutability:** A delay MUST NOT be edited or deleted. Corrections MUST be recorded as a new entry.
- **VM-002-FR-057 — Coordination issues:** Staff MUST be able to record a coordination issue against a project, milestone or task.
- **VM-002-FR-058 — Coordination information:** A coordination issue MUST contain a description, author and timestamp and MAY name one or more related linked vendors.
- **VM-002-FR-059 — Coordination immutability:** A coordination issue MUST NOT be edited or deleted. Corrections MUST be recorded as a new entry.
- **VM-002-FR-060 — No automatic vendor notes:** Recording a delay or coordination issue MUST NOT automatically create a note in a vendor profile.
- **VM-002-FR-061 — Archived project behaviour:** All milestone, task, progress, delay, issue, schedule, price and costing-sheet records on an archived project MUST remain readable. Ordinary changes MUST be refused until the project is restored, except required vendor-link cleanup.
- **VM-002-FR-062 — Actor and time:** Every milestone, task, progress update, delay, coordination issue, schedule and pricing change MUST retain actor and timestamp.
- **VM-002-FR-063 — Screenshot match:** Every screen this module adds or changes MUST look like the uploaded POC screenshots in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`), as VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043 define: an exact match at the screenshot's width where a screenshot exists, no dead space, and Product Owner approval of a mock-up before any screen without a screenshot is built. A screen is not complete until its side-by-side comparison is signed off by the Product Owner.

# 7. Illustrative user-interface layouts

These are functional layout illustrations, not final visual designs. VM-005 owns the final visual implementation. The built screens MUST look like the uploaded POC screenshots as VM-002-FR-063 and VM-005-FR-005 define; these illustrations show function only.

## 7.1 Project overview

A project should communicate progress immediately after opening.

Example:

**Apartment Interior — 3BHK**

- Overall progress: 45%
- Milestones: 2 of 5 completed
- Overdue milestones: 1
- Total tasks: 20
- Completed tasks: 9

A simple progress bar should show the overall percentage.

## 7.2 Main Kanban board

Each milestone is its own horizontal section with three columns.

Example:

**Milestone: Civil Work**

Target date: 30-12-2026  
Responsible vendors: ABC Contractors, XYZ Plumbing  
Progress: 2 of 5 tasks — 40%  
Status: In Progress

| Not Started | In Progress | Done |
|---|---|---|
| Finish plumbing | Wall plastering | Site preparation |
| Install windows | | |
| Paint external wall | | |

**Milestone: Kitchen Installation**

Target date: 15-01-2027  
Responsible vendor: KitchenWorks  
Progress: 1 of 3 tasks — 33%  
Status: In Progress

| Not Started | In Progress | Done |
|---|---|---|
| Manufacture cabinets | Install cabinets | Finalise measurements |

**Standalone Tasks**

| Not Started | In Progress | Done |
|---|---|---|
| Arrange site cleaning | Confirm utility access | Site survey |

Task cards should be draggable between columns.

## 7.3 Collapsed milestone section

A collapsed milestone should still show:

- Milestone name.
- Status.
- Target date.
- Overdue indicator if applicable.
- Responsible vendors.
- Progress percentage and bar.
- Total task count.

Example:

**Civil Work** — In Progress  
2/5 tasks complete — 40%  
Target: 30-12-2026  
Vendors: ABC Contractors, XYZ Plumbing

Clicking the section expands its three Kanban columns.

## 7.4 Milestone progress bar

Example:

**Civil Work**

2 of 5 tasks completed — 40%

[Progress bar: 40%]

The bar is calculated automatically from task statuses.

## 7.5 Overall project progress

Example:

**Project Progress**

9 of 20 tasks completed — 45%

[Progress bar: 45%]

This includes both milestone tasks and standalone tasks.

## 7.6 Overdue milestone

Example:

**Civil Work**

Status: In Progress  
Target date: 30-12-2026  
Overdue: 4 days  
Progress: 40%

The user can expand the milestone to see which tasks remain incomplete.

No separate overdue status is applied to individual tasks.

## 7.7 Alternative List/Timeline view

| Milestone | Target date | Status | Progress | Responsible vendors |
|---|---|---|---:|---|
| Civil Work | 30-12-2026 | In Progress | 40% | ABC Contractors, XYZ Plumbing |
| Kitchen Installation | 15-01-2027 | In Progress | 33% | KitchenWorks |
| Final Handover | 30-01-2027 | Not Started | 0% | Firm team |

The list is an alternative way to view the same milestones and tasks, not a separate data system.

## 7.8 Vendor schedule

Example:

**Milestone: Civil Work**

| Vendor | Work | Date | Start | End | Team size |
|---|---|---|---|---|---:|
| ABC Contractors | Wall plastering | 27-12-2026 | 09:00 | 17:00 | 6 |
| XYZ Plumbing | Plumbing work | 27-12-2026 | 10:00 | 14:00 | 3 |

If ABC Contractors has another overlapping schedule on another project, show a clear overlap warning.

## 7.9 Delay and coordination records

Project, milestone and task detail views should provide clear places to view and record delays and coordination issues.

Each record should display:
- Description.
- Related project/milestone/task.
- Related vendors, if applicable.
- Person who recorded it.
- Date and time.

# 8. Validation and exceptional states

| Situation | Expected result |
|---|---|
| Archived project | Records remain readable; ordinary changes refused |
| Archived milestone | Records remain readable; changes refused until restored |
| Archived task | Task remains readable and restorable |
| Empty milestone | 0%, Not Started, not Completed |
| New task added to completed milestone | Milestone reopens automatically |
| Task moved to another status | Progress history is created |
| Failed drag-and-drop save | Previous status retained and clear error shown |
| Vendor not linked to project | Assignment refused |
| Assigned vendor archived | Vendor remains visible with archived marker |
| Vendor project link removed | That vendor's milestone assignments cleared; other vendors retained |
| Schedule end time not after start | Save refused |
| Team size missing, zero or invalid | Save refused |
| Vendor schedule overlap | Save allowed with warning |
| Price and costing sheet both active | Save refused until one is cleared |
| Wrong costing-sheet file type/content | Upload refused |
| Costing sheet opened while signed out | Access refused |
| Delay or coordination correction | New record added; old record retained |
| Completed milestone with task reopened | Milestone status recalculated and history retained |

# 9. Security, privacy and data integrity

1. Every operation requires an active staff session and server-side authorization.
2. All three approved roles may perform the actions specified in Section 4.
3. Vendors and clients do not have accounts or external access.
4. Costing sheets must not have public URLs.
5. File uploads must be validated by content and size.
6. Progress updates, delays and coordination issues are append-only.
7. Historical prices and costing sheets must remain traceable.
8. Automatic milestone status changes must be auditable.
9. No milestone, task, progress, schedule or history record may be silently deleted.
10. All date-based calculations must use India Standard Time.
11. Archived project and milestone restrictions must be enforced server-side.
12. Financial records owned by VM-006 or future VM-007 must not be rewritten or deleted by this module.

# 10. Success criteria

- **SC-001:** A staff member can create a milestone and add tasks without entering individual task deadlines.
- **SC-002:** The Kanban board is the default project work-management view.
- **SC-003:** Staff can update a task's status through drag-and-drop or an accessible alternative.
- **SC-004:** Every task status change creates a permanent history record with actor and timestamp.
- **SC-005:** Milestone status is always consistent with its task statuses.
- **SC-006:** Empty milestones remain Not Started and 0%.
- **SC-007:** Milestone progress and overall project progress are calculated automatically and correctly.
- **SC-008:** Overdue indicators are applied only to milestones and use IST.
- **SC-009:** Milestone assignments support multiple vendors.
- **SC-010:** Vendor schedule overlaps are detected across projects.
- **SC-011:** A vendor's milestone schedule supports either fixed pricing or a costing sheet, not both.
- **SC-012:** Delay and coordination records are retained permanently.
- **SC-013:** Existing project and vendor records remain intact.
- **SC-014:** Existing automated tests for preserved functionality pass, except tests explicitly superseded by approved behaviour and replaced with appropriate tests.

# 11. Required test coverage

Tests MUST cover:

### Milestones and tasks
- Creating milestones with and without tasks.
- Creating tasks under milestones.
- Creating standalone tasks.
- Archiving and restoring milestones and tasks.
- Refusing ordinary changes to archived projects and milestones.
- Adding a task to a completed milestone.

### Kanban and progress
- Default project view is Kanban.
- Three status columns.
- Milestone sections with independent three-column boards.
- Standalone Tasks section.
- Drag-and-drop task status changes.
- Accessible alternative status control.
- Failed status update handling.
- Permanent progress history.
- Automatic milestone status transitions.
- Reopening a milestone after a task is reopened.
- Milestone progress percentage calculations.
- Overall project progress calculations, including standalone tasks.
- Empty project progress.
- Empty milestone progress.

### Dates and overdue
- Milestone target date validation.
- IST date boundaries.
- Milestone overdue on the day after its target date.
- Completed milestone not flagged overdue.
- Reopened milestone becoming overdue when applicable.
- No task-level overdue or missing-update flags.

### Vendor assignment and scheduling
- Assigning one vendor to a milestone.
- Assigning multiple vendors to a milestone.
- Refusing vendors not linked to the project.
- Archived vendor display.
- Vendor link removal clearing only the affected vendor assignment.
- Schedule creation and validation.
- Overlap across two projects for the same vendor.
- Overlap for different vendors not being flagged.
- Touching schedule times not counting as overlap.
- Invalid team size and time range refused.

### Pricing and files
- Fixed price entry.
- Costing sheet upload.
- Price/file exclusivity.
- Replacement and clearing history.
- Invalid extension, content or file size.
- Costing sheet access when signed out.

### Delays and coordination
- Project-level delay.
- Milestone-level delay.
- Task-level delay.
- Project-level coordination issue.
- Milestone-level coordination issue.
- Task-level coordination issue.
- Optional vendor associations.
- Append-only behaviour.
- No automatic vendor profile note.

# 12. Dependencies and integration contracts

- **VM-001:** Provides staff identity, roles, project records, vendor records and shared audit-history framework.
- **VM-004:** Consumes milestone/task progress, overdue information, schedules and vendor associations for operational visibility and dashboards.
- **VM-005:** Provides the application shell, Kanban presentation, responsive behaviour, forms, controls and accessibility.
- **VM-006:** Owns client financial rules. VM-002 milestone pricing must not alter client financial records.
- **Future VM-007:** May consume vendor milestone pricing/schedule information for purchase orders and payment-side management after approval.
- **Future VM-008:** Owns vendor quotation comparison and selection.
- **Future VM-009:** Owns GST/tax rules.
- **Future VM-010:** May consume milestone/task data for cross-project analytics.

All modules must use stable project, vendor, staff and milestone identifiers.

# 13. Out of scope

The following are not part of this pilot module:

- Vendor or client self-service.
- Vendor logins or vendor progress updates.
- Individual task deadlines and planned dates.
- Individual task vendor assignment.
- Task-level overdue indicators.
- Task-level missing-update reminders.
- Manual milestone or project progress percentages.
- Task dependencies and automated critical-path planning.
- Automatic notifications and reminders.
- Closing or deleting delay/coordination records.
- Vendor procurement, purchase orders, invoices and payments.
- Vendor quotation comparison and selection.
- GST calculation and filing.
- A Gantt-style bar view. The pilot uses the Kanban board and List/Timeline alternative.
- Automatic external calendar integration.
- A separate project-management application or task system.

# 14. Recommended enhancements — not approved implementation requirements

The following ideas may improve the experience but are suggestions only. They MUST NOT be implemented automatically without Product Owner approval.

1. **Quick-add task:** Add a task directly within a milestone without opening a separate form.
2. **Milestone completion celebration:** A subtle visual acknowledgement when all tasks under a milestone become Done.
3. **Progress summary:** A compact summary showing completed, in-progress and not-started task counts.
4. **Milestone search:** Search milestone and task names in larger projects.
5. **Board filters:** Filter by milestone, status or assigned vendor.
6. **Compact/comfortable board density:** Allow staff to choose a more compact board when projects have many tasks.
7. **Recent activity:** Show the latest task status changes in a small project activity feed.
8. **Overdue attention summary:** Show the number of overdue milestones near the top of the project board.
9. **Milestone templates:** Reuse common milestone/task structures for similar projects.

Keyboard task movement is not listed here: it is already required by VM-002-FR-023 and VM-005-FR-034.

These are optional product ideas, not part of the approved pilot scope unless separately accepted.

# 15. Assumptions and PRD alignment

## 15.1 Approved decisions

The following decisions have been confirmed by the Product Owner:

- Firm team means all internal ICON staff across Administrator, Office Team and Accountant roles.
- Tasks are grouped under milestones by default.
- Standalone project tasks are allowed.
- Milestones may exist without tasks.
- The project opens to a three-column Kanban board.
- Each milestone has its own horizontal three-column Kanban section.
- Standalone tasks have their own section.
- Tasks use Not Started, In Progress and Done.
- Task status changes are made through drag-and-drop or an accessible alternative.
- Milestone status and progress are automatically calculated.
- A milestone completes when all its tasks are Done.
- Reopening a task reopens its milestone as appropriate.
- Each milestone has a progress bar.
- The project has an overall progress bar.
- Every task counts equally towards overall project progress.
- Milestones have target dates; tasks do not have individual dates.
- Only milestones can be overdue.
- Vendor responsibility is assigned at milestone level.
- A milestone may have multiple vendors.
- Standalone tasks are internal office-team tasks.
- Vendor scheduling and pricing are managed at milestone/vendor schedule level.
- Delays and coordination issues may be recorded at project, milestone or task level.
- Delay and coordination records are permanent.

These are approved product requirements and MUST NOT be treated as unresolved decisions.

## 15.2 Technical defaults

Where the Product Owner has not specified implementation details, developers should use sensible industry-standard defaults, prioritising simplicity, security, usability and preservation of existing data.

## 15.3 PRD alignment

PRD v1.1, approved on 2026-11-30 (decisions log SET-15), reflects the Kanban-first project experience, milestone/task hierarchy, automatic progress calculations, milestone-only target dates, milestone-level vendor assignments and schedules, and the revised delay/coordination levels (sections 5.4 and 5.9, FR-06 to FR-08).

# 16. Preservation and migration constraints

1. Rebaselining specifications does not authorize replacing the existing application or discarding merged Features 001–006.
2. Existing project, vendor, vendor-project link, financial, document and history data must be preserved.
3. Existing timeline items must be mapped into the new milestone/task model without losing their names, descriptions, dates, progress updates, responsible parties or history.
4. Existing item deadlines cannot simply be discarded. How they are retained is decided by the Product Owner in Section 16.1 (decisions 3 and 5), not by the migration plan.
5. Existing task pricing and costing-sheet records must be preserved and mapped to the correct milestone/vendor schedule where that relationship can be established reliably.
6. If an existing record cannot be mapped reliably, it must be retained and flagged for reconciliation rather than silently discarded.
7. Existing append-only progress, delay and coordination records must remain intact.
8. No destructive database reset, data wipe, financial-history rewrite or deletion of retained records is permitted without explicit Product Owner approval.
9. Existing regression tests must be retained and updated only where assertions are directly superseded by approved requirements.
10. Implementation must use approved feature branches and the repository's review process.
11. No unreviewed direct changes to protected `main` are permitted.

## 16.1 Approved legacy timeline migration decisions

Approved by the Product Owner on 2026-11-30 (audit finding AUD-06; decisions log SET-13). They govern how existing Feature 002 timeline items (type Milestone or Activity, each with an optional planned start date, a required deadline, at most one responsible party, and a status set by progress updates) move into the model in Sections 3 and 6. They apply to existing data only; new records follow Sections 3 and 6.

1. **Vendor-assigned activities:** one new milestone MUST be created for each existing activity with vendor responsibility. The activity MUST become a Task within that milestone, and its vendor responsibility MUST move to the new milestone.
2. **Activities without vendor responsibility:** each MUST become a standalone Task (VM-002-FR-014, FR-015). No artificial milestone may be created.
3. **Activity deadlines:** for a vendor-assigned activity, the old deadline MUST become the new milestone's target date. For an activity without vendor responsibility, the old deadline MUST be kept as historical information only; no Task deadline may be created (VM-002-FR-008).
4. **Activity statuses:** Not Started (also called Pending) becomes Not Started; In Progress becomes In Progress; Done (also called Completed) becomes Done. A legacy status that cannot be mapped clearly MUST be preserved and flagged for manual reconciliation, never guessed.
5. **Existing milestone dates:** an existing milestone's old deadline MUST become its target date. The original deadline and planned date MUST be preserved in migration history. A milestone that cannot be matched reliably MUST be flagged. (The Product Owner chose the deadline because the legacy planned date was the planned start date, while the target date is the date the checkpoint should be achieved, Section 3.6.)
6. **Existing vendor schedules:** each schedule MUST be linked to the new milestone created from its corresponding vendor-assigned activity, keeping vendor, work description, work date, start time, end time and team size. A schedule that cannot be matched MUST be preserved as historical data and flagged for manual reconciliation; it MUST NOT be discarded for lacking the milestone that VM-002-FR-041 requires of new schedules. Prices and costing sheets stay with their schedule (item 5 above).
7. **Multiple or unclear vendor assignments:** if one activity has several vendors, one milestone MUST be created with all of them assigned (VM-002-FR-004). An assignment that cannot be matched confidently MUST be preserved in migration history and flagged for reconciliation, never guessed or silently discarded.
8. **Progress and audit history:** all existing progress updates, date and responsibility changes, delays, coordination issues and history entries MUST be preserved exactly, with their original actors and timestamps, and MUST NOT be rewritten. No historical Task update may be fabricated (VM-001-FR-066). Each migrated Task's progress history begins at migration, with its initial status clearly identified as migrated legacy data.

Further details, approved by the Product Owner on 2026-11-30 (decisions log DEC-23):

- **DEC-23.1 — Existing milestones with no tasks:** the milestone MUST stay visible and, under the automatic status rules (VM-002-FR-003, FR-025), show Not Started with 0% progress. Its original legacy status, including Done, and its history MUST be preserved as historical information. No artificial Task may be created to make it appear completed.
- **DEC-23.2 — Migrated milestone names:** each new milestone created under decision 1 MUST take the original activity's name. The activity also becomes its Task, so the two names may initially be identical. Staff may rename the milestone later.
- **DEC-23.3 — Matching existing vendor schedules (decision 6):** a schedule MUST be matched by an explicit activity reference where one is available. Otherwise it MAY be matched only when project and vendor match and there is exactly one unambiguous candidate activity. Matching MUST NOT be guessed from dates or vendor names alone. Ambiguous or unmatched schedules MUST be preserved as historical data and flagged for manual reconciliation.
- **DEC-23.4 — Archived timeline items:** archived activities and milestones MUST be preserved as archived historical records, with their original dates, vendor associations, status and progress history. Archived activities MUST NOT be converted into active milestones or Tasks, and archived milestones MUST NOT be reactivated. Archived items MUST be excluded from active project progress and dashboard counts.

# 17. Definition of done

VM-002 is complete for the pilot when:

- All approved requirements in Sections 3–6 are implemented and tested.
- The project opens to the Kanban board.
- Milestones and tasks are organised in the approved hierarchy.
- Standalone tasks work correctly.
- Drag-and-drop status updates work and are auditable.
- Milestone and project progress are calculated correctly.
- Empty milestone and empty project behaviour is correct.
- Milestone-only target dates and overdue indicators work using IST.
- Multiple vendor milestone assignments work.
- Vendor milestone schedules and overlap warnings work.
- Milestone/vendor schedule pricing and costing sheets work.
- Project-, milestone- and task-level delays and coordination issues work.
- Archived project and milestone protections work.
- Existing data is preserved through any required migration.
- Lint, typecheck, build and automated tests pass.
- Desktop and mobile layouts are verified through VM-005 against approved visual references.
- No unapproved feature scope or destructive data operation is introduced.
- The implementation has passed the project's normal review and delivery gates.

# 18. Product Owner approval and change control

**Approval status:** APPROVED — PRODUCT OWNER  
**Approved scope:** The complete product requirements in this specification, including the milestone/task structure, Kanban board, automatic progress, milestone dates, vendor assignments, scheduling, costing, delays and coordination issues.

The Product Owner is the final authority for material product behaviour and scope.

The development team may make routine technical decisions using sensible industry-standard defaults, provided they do not alter approved product behaviour, permissions, security expectations, financial rules or data integrity.

Any proposed material change to these requirements must be presented to the Product Owner with its reason and impact before implementation.

Approval of this specification establishes the product-requirements baseline. It does not independently authorize destructive database operations, unreviewed repository changes or immediate production deployment.

---
