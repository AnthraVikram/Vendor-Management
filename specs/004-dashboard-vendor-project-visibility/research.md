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

## R-05 Bottom-panel paging (added 2026-12-03, FR-034)

- **Decision**: keyset (cursor) paging over the existing newest-first orderings, with an `as_of` bound fixed by the first page and carried in an opaque, validated cursor; 10 rows per page; automatic loading by an `IntersectionObserver` rooted on each panel's own scroll viewport.
- **Rationale**: offsets repeat or skip rows when records are added between pages; keyset with a fixed upper bound cannot. The orderings already exist (`createdAt desc, id desc`), so no schema change. The observer needs no scroll listeners and works for wheel, touch and keyboard focus alike.
- **Alternatives rejected**: offset paging (duplicates and gaps); loading everything and hiding rows (FR-034 forbids it); a Load more button (Product Owner choice); live updates pushing new rows into place (scroll jumps; reload is enough at pilot scale).

## R-06 Charts without a library (added 2026-12-03, FR-035)

- **Decision**: HTML and CSS stacked bars, one shared component.
- **Rationale**: four small charts of counts; a library would be a new dependency (constitution II) for less accessible SVG output. Bars with visible numbers and links meet SC-001 and the text-plus-colour rule.

## R-07 Hidden scrollbars (added 2026-12-03, FR-034)

- **Decision**: `scrollbar-width: none` plus `::-webkit-scrollbar { display: none }` on the viewport only, a focusable labelled viewport, a bottom fade while more rows exist, and `overscroll-behavior-y: auto`.
- **Rationale**: keeps every scrolling input working, gives keyboard users a focus target and sighted users a cue that the list continues, and lets touch users carry on scrolling the page at a panel's end.

## R-08 Vendor master-detail (added 2026-12-03, FR-036)

- **Decision**: the address (`#/vendors/:id`) is the selection; the directory pane and the profile are the existing pages composed side by side at 1150 pixels and wider.
- **Rationale**: reload, links and back and forward keep working, the narrow-screen pages stay as built, and no new API is needed.
