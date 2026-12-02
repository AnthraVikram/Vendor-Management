# VM System specification baseline

This folder holds the fresh, coordinated specification baseline for the Vendor Management System (VM System).

**Status**: approved baseline. `docs/prd.md` version 1.1 is the approved, governing Product Requirements Document (decisions log SET-15, 2026-11-30). VM-001 to VM-006 are the approved pilot modules: their specifications, plans and task lists are approved (plans and task lists under SET-25, 2026-12-01), and they are to be implemented in the order VM-001 → VM-005 → VM-002 → VM-004 → VM-003 → VM-006 (SET-23). Each implementation pull request must still pass the delivery gates in the constitution, and open decisions in [decisions.md](decisions.md) are settled before the tasks that depend on them. VM-007 to VM-010 are deferred: they have no approved plan or task list and are not approved for implementation.

**Governing sources, in order of authority**: `docs/prd.md`, `.specify/memory/constitution.md`, the ten specifications in this folder, and [decisions.md](decisions.md). Existing code and tests (evidence of current behaviour), `specs/001` to `specs/006` (historical reference only) and `docs/images/` (visual reference only) are traceability evidence and never override the governing sources.

| Document | Content |
|---|---|
| [decisions.md](decisions.md) | Decisions, assumptions, unresolved questions, sync items, deviations |
| [roadmap.md](roadmap.md) | Delivery roadmap, pilot requirements, gates. Stage descriptions 2 to 6 are partly superseded (see the note in the file) |
| [testing-strategy.md](testing-strategy.md) | Test and acceptance strategy |
| [prd-amendments-proposed.md](prd-amendments-proposed.md) | Proposed wording, with the status of each proposal |
| [current-state.md](current-state.md) | Historical: what existed on 2026-11-24. Superseded where misleading |
| [traceability.md](traceability.md) | Historical: generated for the 2026-11-24 drafts. Superseded where misleading |
| [architecture.md](architecture.md) | Historical: module boundaries as drafted on 2026-11-24. Superseded where misleading |
| [cross-spec-review.md](cross-spec-review.md) | Historical: the 2026-11-24 dependency review. Superseded where misleading |

| Module | Phase | Specification | Plan and tasks |
|---|---|---|---|
| [001 Core Authentication & Directory](001-core-authentication-directory/spec.md) | Pilot | Approved | Approved (SET-25, 2026-12-01) |
| [002 Timelines & Delays](002-timelines-delays/spec.md) | Pilot | Approved | Approved (SET-25, 2026-12-01) |
| [003 Import, Documents & Advances](003-import-documents-advances/spec.md) | Pilot | Approved | Approved (SET-25, 2026-12-01) |
| [004 Dashboard & Vendor/Project Visibility](004-dashboard-vendor-project-visibility/spec.md) | Pilot | Approved | Approved (SET-25, 2026-12-01) |
| [005 UI/UX Overhaul](005-ui-ux-overhaul/spec.md) | Pilot | Approved | Approved (SET-25, 2026-12-01) |
| [006 Client Financial Management](006-client-financial-management/spec.md) | Pilot | Approved | Approved (SET-25, 2026-12-01) |
| [007 Vendor Financial Management](007-vendor-financial-management/spec.md) | Deferred | Draft with owner decisions | Not approved for implementation; do not plan |
| [008 BOQ Management & Comparison](008-boq-management-comparison/spec.md) | Deferred | Approved, not implementation-ready | Not approved for implementation; do not plan |
| [009 GST & Financial Compliance](009-gst-financial-compliance/spec.md) | Deferred | Draft with owner decisions | Not approved for implementation; do not plan |
| [010 Unified Dashboard & Cross-Project Analytics](010-unified-dashboard-analytics/spec.md) | Deferred | Draft with owner decisions | Not approved for implementation; do not plan |

## Reading a requirement

`**VM-004-FR-001** [Preserved | PRD FR-04 | H 001/FR-025, 001/FR-026]: text`

- **Preserved**: existing behaviour, kept. **Improved**: existing behaviour, changed for the better. **Superseded**: replaces the named historical requirement. **New**: a gap closed under the PRD or an owner direction. **Deferred**: not in the pilot. **Owner approval**: not decided.
- `H 001/FR-025` is requirement FR-025 of the historical specification `specs/001-*`. A letter suffix such as FR-008a is a separate requirement.
- VM-001 to VM-003 use a different heading form, `**VM-001-FR-001 — Title:**`, without disposition or historical tags. Their preservation and migration rules are in each specification's preservation section.
- Where a Preserved requirement summarises a longer historical rule, the historical text and its passing tests remain the evidence for the detail. A difference between them is a finding, not a licence to change behaviour.
