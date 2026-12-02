# End-to-end delivery roadmap

**Status**: Historical planning guidance, being reconciled with the approved baseline (current governing versions: PRD v1.3, Constitution v2.2.1, the ten specifications and the decisions log through SET-20). It is not an approved implementation plan; each module's own plan and tasks govern its implementation. No dates are given: team capacity and several decisions are not known.

## Pilot requirements

These cover PRD FR-17 and section 10. They are owned here because they span every module.

- **VM-PILOT-FR-001** [New | PRD FR-17, 10.1]: The pilot MUST run in its own environment with its own database, file store, secrets and accounts, sharing nothing with development or production.
- **VM-PILOT-FR-002** [Improved | PRD FR-17 | H 004/FR-032, 004/FR-033, 004/FR-034, 004/FR-035]: The pilot MUST use fictional sample data that covers every state the pilot journeys need, including client finance. People and firms MUST be fictional, emails `example.com`, phones from the fictional range. Running the sample data again MUST NOT duplicate, change or delete records.
- **VM-PILOT-FR-003** [New | PRD FR-17, 10.1]: No real ICON data may be entered until the owner approves the environment, access, backup and restore, and acceptance results.
- **VM-PILOT-FR-004** [New | PRD FR-17, 9.3]: Database and file storage MUST be backed up as a pair in the README order, and a full restore MUST be proven in a separate place before pilot users start.
- **VM-PILOT-FR-005** [New | PRD FR-17, 9.1]: The pilot MUST be served over HTTPS with the protections in VM-001-FR-069, secrets outside the repository, and no seeded default passwords.
- **VM-PILOT-FR-006** [New | PRD 9.2]: The running application MUST use the restricted database access in VM-006-FR-047. Migrations MUST use separate credentials.
- **VM-PILOT-FR-007** [New | PRD 9.5]: Continuous integration MUST also build the web application, and the pilot MUST run the built version of a tagged commit.
- **VM-PILOT-FR-008** [New | PRD 10.2]: A rollback or disablement procedure MUST be written and rehearsed.
- **VM-PILOT-FR-009** [New | PRD 10.3]: Pilot users MUST have one place to report issues, and each report MUST be classed as defect, usability or new capability. Feedback authorises no rule change by itself.
- **VM-PILOT-FR-010** [Owner approval | PRD 10.1]: Host, access list, backup frequency, copies and deletion of old backups are undecided (DEC-15). This is separate from document retention.

## Sequence

> **Historical stage descriptions (2026-11-30).** The "Work" descriptions of stages 2 to 6 were written for the 2026-11-24 drafts, before VM-001 to VM-006 were rewritten and approved. Where they conflict with the approved specifications they are superseded. For example, stage 3 now also includes invitations, one-time codes, verified contacts, the staff transition and emergency recovery (VM-001), and stage 5 includes the milestone and task model and the legacy timeline migration (VM-002), not only verification. The stages and their gates are unchanged; the order within stage 5 is set by SET-23 and carry no dates.

| Stage | Work | Depends on | Exit gate |
|---|---|---|---|
| 1. Baseline approval | Owner reviews this folder | None | **G1**: owner approves; baseline committed (DEC-18) |
| 2. Verification first | Map every pilot acceptance scenario to a test; record gaps | G1 | Gap list agreed |
| 3. Module 001 | Throttle, timing, sessions, headers, completion date | 2 | **G2**: tests green, permissions checked route by route |
| 4. Module 005 | Tokens, components, top navigation, then page by page | 3, DEC-19 | **G3**: owner visual review |
| 5. Modules 002, 004, 003 | VM-002, then VM-004 immediately after, with no pilot deployment between them; VM-003 may run in parallel once VM-001 is merged (SET-23) | 4 (VM-003: 3) | Module tests green |
| 6. Module 006 | Verification, restricted database access, route parity | 003, 004 | **G4**: financial figures reconciled by hand |
| 7. Integration | Cross-module journeys, full regression, accessibility | 5, 6 | All suites green |
| 8. Security and data checks | Permissions, documents, headers, restricted access, restore | 7 | No open critical defect |
| 9. Pilot environment | Build, deploy, sample data, backup, restore, rollback | 8, DEC-15 | **G5**: owner approves pilot start |
| 10. Pilot | ICON staff use sample data and give feedback | G5 | Feedback classified |
| 11. Refinement | Fix defects; approved usability changes | 10 | **G6**: PRD 10.2 criteria met |
| 12. Production readiness | Review below | G6 | **G7**: owner approves real data |
| 13. Production deployment | Deploy, restore test, import real vendors | G7 | Smoke test passes |
| 14. Handover | Guides, operations notes, ownership | 13 | Owner accepts |
| 15. Deferred modules | 008, then 007; 009 when approved; 010 | Decisions, PRD amendments, specs completed | Own gates |

**Critical path**: baseline approval → 001 → 005 → 002 → 004 → 006 → pilot environment → pilot → production.

**Parallel work**: 003 alongside 005, 002 and 004 once 001 is merged (SET-23); 002 and 004 are sequential; pilot environment preparation and sample data after DEC-15; business decisions for 007 to 010 at any time.

## Database and API changes in the pilot

Superseded for VM-002: the approved migration of existing timeline items into milestones and tasks (VM-002 Section 16.1, SET-13) changes stored data and the data model, so this paragraph no longer holds for that module. Nor does it hold for VM-001: the approved transition of existing staff accounts to verified contacts (VM-001 Section 15.1, SET-14) needs new verified-contact data. Otherwise: no table or column change is planned. The one database change is access rights for the running application (VM-006-FR-047), applied by a script and not by a schema migration. API changes are limited to those in each module's `contracts/http-api.md`.

## Production readiness review

- PRD 10.2 criteria met, with evidence.
- Permission, document, financial and restore checks repeated on the production environment.
- Monitoring, log review and an incident contact named.
- Backup retention decided (DEC-15) and scheduled.
- Real-data import rehearsed on a copy.
- Access list reviewed; pilot accounts and sample data not carried over.

## Documentation and handover

Staff guide per journey, Administrator guide, Accountant guide, operations guide (deploy, backup, restore, rollback, access removal, emergency Administrator recovery under VM-001 Section 15.1 and DEC-25, including the designated primary and any backup recovery custodian; the designated deployment operator and their responsibilities (DEC-26.1); who may act as the second authorised representative (DEC-26.3); approved delivery of temporary credentials (DEC-26.2); the restricted Emergency Account Recovery Register and its retention (DEC-26.4); and the matching application-history entry (DEC-26.5; actor ICON Emergency Recovery under DEC-27)), known limitations, and the decisions log.

## Phase of every module

| Module | Phase | Why |
|---|---|---|
| 001 to 006 | Initial pilot | PRD 6.1 |
| 007, 008 | First production release or later: owner decides (DEC-16) | PRD 6.2 |
| 009 | Separate approval with accountant input | Not in the PRD |
| 010 | Later: owner decides (DEC-16). Existing summaries are in the pilot | FR-15 covers existing summaries only |
| Remaining steps of the 18-step workflow | Future direction | PRD 3.2, 11. The source document is not in the repository |
