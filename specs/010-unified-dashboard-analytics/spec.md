# Feature Specification: 010 Unified Dashboard & Cross-Project Analytics

**Module**: VM-010 | **Phase**: Deferred (existing summaries stay in the pilot under VM-004) | **Created**: 2026-11-24 | **Revised**: 2026-11-30 | **Status**: Boundary draft with owner decisions. **Deferred — not implementation-ready.**

**Feature directory**: `specs/010-unified-dashboard-analytics`

**PRD coverage**: existing summaries are FR-15 and stay in VM-004. New analytics are not listed in PRD sections 6.2 or 11. Proposed FR-21 is **not adopted** ([prd-amendments-proposed.md](../prd-amendments-proposed.md)); adopting it needs separate owner approval.

## Purpose and scope

Management sees the firm's position across projects, compares projects and trends, and drills down to the records behind each figure, without changing any record or any existing dashboard.

**Named by the owner**: firm-wide operational and financial summaries, charts, filters, trends, cross-project comparisons, attention indicators and project-level drill-downs.

**Owns**: a separate, future management analytics layer: cross-project analytics, comparisons, trends, charts, filters and firm-wide attention indicators, and the written definition of each of its figures.

**Does not own**: the existing operational dashboard, project and vendor visibility and pilot summaries (VM-004); milestones, tasks, progress and delay rules (VM-002); client financial records and verification (VM-006); vendor financial records (VM-007); quotations and selections (VM-008); tax rules and GST breakdowns (VM-009); records, roles and history (VM-001); presentation and status treatments (VM-005). VM-010 stores no business data.

## Clarifications

### Session 2026-11-30

Owner decisions supplied directly, without a question round.

- Q: How are VM-004 and VM-010 separated? → A: VM-004 keeps the existing operational dashboard, project and vendor visibility and pilot summaries. VM-010 is a separate future management analytics layer adding cross-project analytics, comparisons, trends, charts, filters and firm-wide attention indicators. It never replaces, duplicates or redefines VM-004 metrics, whose definitions and calculations stay unchanged.
- Q: Which operational analytics may VM-010 provide? → A: Cross-project views and comparisons of project counts by status, project progress (VM-002 formula), milestone delays and performance (VM-002 rules), vendor workload and allocation (approved VM-004 and VM-002 data, respecting milestone-level responsibility), and cross-project operational comparisons and trends. No task-level vendor assignments, task deadlines or missing-update indicators. Future analytics, not pilot requirements.
- Q: Are financial analytics included? → A: Deferred until their source modules and rules are approved and reliable: client and vendor totals and comparisons, outstanding amounts, margin and profitability, GST breakdowns and tax comparisons, and combined client and vendor figures. VM-010 never invents financial formulas, duplicates financial records, calculates tax, or combines client and vendor money without separate explicit approval.
- Q: May VM-010 show a firm-wide queue of client records awaiting verification? → A: Yes, read-only. VM-006 remains the sole owner of client records, verification states and rules. Each entry opens the VM-006 record, where VM-006 permissions and workflow apply. VM-010 creates no verification process and changes no state; visibility follows VM-006 permissions.
- Q: How are permissions and financial inference handled? → A: Every figure follows its source modules' server-enforced permissions, equally for records, aggregates, charts, exports and drill-downs. VM-010 never reveals a restricted amount through totals, averages, comparisons, filters, charts or inference; if a figure cannot be shown safely, it is withheld. No new roles. Any further restriction on firm-wide totals needs separate owner approval.
- Q: What do date filters mean? → A: There is no universal date meaning. Each metric defines its own date basis appropriate to its source module (for example project start or expected completion, milestone target date, financial transaction date, record-entry timestamp). Financial analytics keep the date rules of VM-006, VM-007 and VM-009; unresolved date treatment stays with the owning module.
- Q: Which warnings and thresholds may VM-010 use? → A: Only approved source-module rules: milestone delays from VM-002, project health and dashboard status from VM-004, financial warnings from the relevant financial module if later approved. VM-010 invents no thresholds, warning states or red or amber indicators; any new cross-project threshold needs an explicit definition and owner approval.

### Session 2026-12-02

- Q: Must the screens of this module look like the uploaded POC screenshots? → A: Yes, exactly. Every screen this module adds or changes follows VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043: it matches its screenshot in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) at the screenshot's width, has no dead space and fits the screen, and a screen without a screenshot is approved by the Product Owner as a mock-up before it is built.

## Roles and permissions

Only the three existing roles. VM-010 has no permissions of its own beyond viewing.

| Action | Administrator | Accountant | Office Team |
|---|---|---|---|
| View a VM-010 figure, chart, drill-down or export | Only as the source modules allow for every record behind it | Same | Same |
| View the firm-wide client verification queue | As VM-006 allows | As VM-006 allows | As VM-006 allows |
| Verify, reject or change any record from VM-010 | No: VM-010 opens the source record, where its own module's rules apply | No | No |

Any narrower access to firm-wide totals needs separate owner approval.

## User Scenarios & Testing

Deferred module. Scenarios cover decided rules only; specific metrics wait for DEC-14.

### User Story 1 - Compare projects without disturbing the pilot dashboard (Priority: P1)

Management compares projects across the firm while the existing VM-004 dashboard stays exactly as it is.

**Why this priority**: the module's main purpose, with no risk to pilot behaviour.

**Independent Test**: compare VM-004 metrics before and after VM-010 exists, and reconcile VM-010 operational figures with source records.

**Acceptance Scenarios**:

1. **Given** the VM-004 dashboard, **When** VM-010 is added, **Then** every VM-004 metric keeps its definition, calculation and result.
2. **Given** a VM-010 count of projects by status, **When** it is opened, **Then** the records behind it add up to it.
3. **Given** a VM-010 progress figure for a project, **When** compared with the project's VM-002 progress, **Then** they are equal.
4. **Given** a VM-010 milestone-delay figure, **When** checked, **Then** it counts exactly the milestones overdue under VM-002-FR-033.
5. **Given** vendor workload, **When** shown, **Then** it is based on milestone-level vendor responsibility (VM-002-FR-004) and links, never on task-level assignments.

### User Story 2 - See records awaiting verification across the firm (Priority: P2)

Staff see, in one place, client records waiting for verification, as VM-006 permissions allow.

**Why this priority**: saves visiting each project, without creating a second workflow.

**Independent Test**: open the queue as each role and act on an entry.

**Acceptance Scenarios**:

1. **Given** client records awaiting verification on several projects, **When** the queue opens, **Then** it lists them read-only, as VM-006 permissions allow.
2. **Given** an entry, **When** selected, **Then** the VM-006 record opens, and verification there follows VM-006 rules and permissions.
3. **Given** the queue, **When** viewed, **Then** it offers no action that changes a record's state.

### User Story 3 - Trust every figure (Priority: P1)

Every figure is safe, defined and explainable.

**Why this priority**: analytics must never mislead or leak restricted information.

**Independent Test**: try to infer restricted amounts, inspect each figure's definition, and break a source.

**Acceptance Scenarios**:

1. **Given** a person not allowed to see some amounts, **When** a total, average, comparison, filter, chart, drill-down or export would reveal them, **Then** the server withholds the figure rather than show a partial or misleading value.
2. **Given** any figure, **When** its definition is shown, **Then** it states its formula, inclusion rule and date basis.
3. **Given** any warning indicator, **When** checked, **Then** it comes from an approved source-module rule or an owner-approved threshold.
4. **Given** missing or unavailable source data, **When** a figure depends on it, **Then** it shows as not available, never as zero.
5. **Given** a drill-down, **When** opened, **Then** the records shown add up to the figure, subject to permissions.

### Edge Cases

- A project has no tasks: progress follows VM-002 (0%); it is not treated as missing data.
- A milestone has no target date: it is never counted as delayed (VM-002).
- Archived projects: inclusion is defined per metric (DEC-14).
- A source module is not yet built or approved (for example VM-007): figures depending on it are not offered.
- A filter's date basis differs between two metrics: each applies its own basis; no single date filter is assumed for all.
- A figure would reveal a restricted amount to the viewer: it is withheld, with the reason, not shown as zero.

## Requirements

### Functional Requirements

All requirements below are deferred. None is approved for implementation until the remaining DEC-14 details are settled, PRD FR-21 is adopted, the module is planned, and the owner approves it.

#### Approved boundaries

- **VM-010-FR-001** [Deferred | PRD FR-15]: Figures MUST be derived from the owning modules' records and stored nowhere else as business data.
- **VM-010-FR-003** [Deferred | PRD FR-15]: Every figure MUST open the records behind it, and those records MUST add up to the figure, subject to the viewer's permissions.
- **VM-010-FR-004** [Deferred | PRD 9.2]: Client and vendor money MUST be shown as separate figures. A combined figure needs its own explicit approval.
- **VM-010-FR-006** [Deferred | PRD 9.4]: Charts MUST have a text or table equivalent and MUST NOT rely on colour, following VM-005.
- **VM-010-FR-013** [Deferred | PRD FR-15]: When source data is missing or unavailable, a figure MUST show as not available with the reason, never as zero.

#### Owner-approved decisions

- **VM-010-FR-002** [Deferred | PRD FR-15]: Every figure MUST have a written definition, formula, inclusion rule and date basis, and every warning indicator its rule source, approved before it is built. Warnings MUST come only from approved source-module rules: milestone delays from VM-002, project health and dashboard status from VM-004, financial warnings from the relevant financial module once approved. VM-010 MUST NOT invent thresholds, warning states or red or amber indicators; any new cross-project threshold needs an explicit definition and owner approval (decided 2026-11-30).
- **VM-010-FR-005** [Deferred | PRD FR-13, 9.2]: Every figure MUST follow the server-enforced permissions of all its source modules, equally for individual records, aggregates, charts, exports and drill-downs. VM-010 MUST NOT reveal a restricted amount through totals, averages, comparisons, filters, charts or indirect inference; a figure that cannot be shown safely to a viewer MUST be withheld rather than shown with a misleading value. No new role is created. Any additional restriction on firm-wide totals needs separate owner approval (decided 2026-11-30).
- **VM-010-FR-007** [Deferred | PRD FR-15]: VM-004 MUST keep ownership of the existing operational dashboard, project and vendor visibility and pilot summaries (VM-004-FR-016 to FR-029 and FR-031). VM-010 is a separate future management analytics layer and MUST NOT replace, duplicate or redefine any VM-004 metric; VM-004 definitions and calculations stay unchanged (decided 2026-11-30).
- **VM-010-FR-008** [Deferred | PRD FR-12]: VM-010 MAY show a firm-wide, read-only queue of client financial records awaiting verification. VM-006 MUST remain the sole owner of those records, their verification states and rules (VM-006-FR-001, FR-045). Each entry MUST open the VM-006 record, where VM-006 permissions and workflow apply. VM-010 MUST NOT create another verification process or change any record's state, and the queue's visibility MUST follow VM-006 permissions (decided 2026-11-30).
- **VM-010-FR-009** [Deferred | PRD 6.2, 9.2]: Financial analytics MUST stay deferred until their source modules and rules are approved and reliable: client financial totals and comparisons (VM-006), vendor financial totals and comparisons (VM-007), outstanding client and vendor amounts, project margin and profitability, GST breakdowns and tax comparisons (VM-009), and combined client and vendor figures. When offered, they MUST use the owning modules' definitions and date rules. VM-010 MUST NOT invent financial formulas, duplicate financial records, calculate tax figures, or combine client and vendor money without separate explicit approval (decided 2026-11-30).
- **VM-010-FR-010** [Deferred | PRD FR-15]: There is no universal date meaning. Each metric MUST define its own date basis appropriate to its source module, for example project start or expected completion date, milestone target date, financial transaction date, or record-entry timestamp. A single date filter MUST NOT be assumed to apply to every metric. Financial analytics MUST keep the date distinctions of VM-006, VM-007 and VM-009; unresolved date treatment stays with the owning module (decided 2026-11-30).
- **VM-010-FR-011** [Deferred | PRD FR-15]: VM-010 MAY provide cross-project views and comparisons of: project counts by status; project progress, using VM-002's task-based formula (VM-002-FR-030); milestone delays and performance, using VM-002's date and status rules (VM-002-FR-025, FR-033); vendor workload and allocation across projects, using approved VM-004 and VM-002 data and respecting milestone-level vendor responsibility (VM-002-FR-004); and cross-project operational comparisons and trends. It MUST NOT introduce task-level vendor assignments, task deadlines or missing-update indicators (VM-002-FR-036). These are future analytics, not pilot requirements (decided 2026-11-30).

#### Unresolved

- **VM-010-FR-012** [Owner approval | PRD FR-15]: [NEEDS CLARIFICATION: DEC-14 the specific metrics, charts, comparisons and trend periods for a first release, with their definitions and inclusion rules (including archived projects); the vendor workload measure; whether exports are offered; whether any further restriction on firm-wide totals is wanted; and, once source modules are approved, which financial analytics, including margin, are offered]
- **VM-010-FR-014** [Clarified 2026-12-02 | PRD FR-16, 7.3]: Every screen this module adds or changes MUST look like the uploaded POC screenshots in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`), as VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043 define: an exact match at the screenshot's width where a screenshot exists, no dead space, and Product Owner approval of a mock-up before any screen without a screenshot is built. A screen is not complete until its side-by-side comparison is signed off by the Product Owner.

### Key Entities

- None. This module stores no business data.
- **Figure definition** (documentation, not stored data): formula, inclusion rule, date basis, warning rule source, and source modules whose permissions apply.

## Success Criteria (provisional)

- **SC-001**: Every figure reconciles to the records behind it, subject to permissions.
- **SC-002**: Every VM-004 metric gives identical results before and after VM-010 exists.
- **SC-003**: VM-010 progress and milestone-delay figures always equal their VM-002 values.
- **SC-004**: No viewer can obtain a restricted amount through any aggregate, chart, filter, export or drill-down.
- **SC-005**: Every figure states its formula, inclusion rule and date basis, and every warning names its approved rule source.
- **SC-006**: No VM-010 action changes any record's state, including client verification.
- **SC-007**: Missing or unavailable data is never shown as zero.

## Dependencies

- **VM-001**: records, roles, history. **VM-002**: milestones, tasks, progress and delay rules. **VM-003**: documents and retention, for drill-downs. **VM-004**: existing dashboard and visibility, unchanged. **VM-005**: presentation and status treatments.
- **VM-006**: client records and verification. **VM-007**: vendor records. **VM-008**: BOQ, quotations and selections. **VM-009**: tax rules and GST breakdowns.
- Operational analytics can use VM-001, VM-002 and VM-004 data once their metrics are approved. Financial analytics wait for the relevant approved and reliable sources.

## Out of scope

- Any change to VM-004's dashboard or metrics.
- Forecasting, profit and loss, balance sheets, scheduled reports, external sharing, AI insights.
- Writing to or changing the state of any record, including verification.
- Its own financial formulas, tax calculations, or combined client and vendor figures without separate approval.
- Task-level assignments, deadlines or missing-update indicators.

## Design principles for future specification (not requirements)

- Show each figure's definition and date basis on request.
- Make unavailable and withheld figures visibly different from zero.
- Use VM-005 status treatments only for approved source-module states.

## Reference only

StudioFlow section 11 and the POC dashboard show proposals, not approved metrics.

## Technical implementation notes

- Figures are computed on request from source modules' data through their own permission checks; nothing is copied into VM-010 storage.
- Aggregates are computed only over records the viewer may see in full; otherwise the figure is withheld.

## Implementation readiness

**Blocked** by the remaining DEC-14 details, PRD FR-21 adoption, approval and reliability of source modules for any financial analytics, and owner approval of this specification. No plan or tasks are written.
