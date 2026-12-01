# Research: VM-003 Import, Documents & Advances

## R-01 Retention start

- **Decision**: a pure function `retentionStart(project)` returns the VM-001-FR-055 completion date when the project is Completed, and nothing otherwise (reopened or unknown: not started). Vendor-only documents have no start; they are kept while the vendor exists (FR-026). Nothing uses it to delete anything (FR-023, FR-024, FR-027).
- **Rationale**: the spec needs the start to be determined correctly; it asks for no stored value and no clean-up job.
- **Alternatives considered**: a stored column (risk of drift; needs a migration).

## R-02 Duplicate phones

- **Decision**: keep the existing shared phone key (spaces and dashes removed) and check phone and alternate phone against every vendor, archived ones included, in both the form and the import (FR-011). Add tests where coverage is missing.

## R-03 Advance journey

- **Decision**: no rule in VM-003. Both entry routes call VM-006's receipt rules; the older advance-only route stays limited to reviewers (FR-018, FR-020, SET-11).
