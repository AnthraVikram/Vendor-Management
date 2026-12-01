# Shared architecture and module integration

> **Superseded where misleading (2026-11-30).** Historical reference only. Its requirement numbers and its "additive migrations only" and "no schema change" assumptions predate approved VM-001 and VM-002, which need data-model changes. The approved PRD v1.1, Constitution v2.1.0, the ten specifications and [decisions.md](decisions.md) govern.

Describes the existing architecture and the rules all ten modules follow. Nothing here replaces working technology.

## Shape

| Layer | Today | Rule |
|---|---|---|
| Web | React 19, Vite, TypeScript; hash routes; plain CSS tokens | One shared style sheet and component set (005) |
| API | Express 4, TypeScript, Zod validation; one router per area under `/api` | Server decides every permission and rule |
| Data | PostgreSQL 17, Prisma 6, 42 models, 6 migrations | Reviewed, additive migrations only |
| Files | `FILE_STORAGE_DIR` on disk, random storage keys | Served only through authenticated routes |
| Tests | Vitest, Supertest, isolated guarded database | Guards stay effective |

## Module ownership

| Module | Owns data | Owns rules | Consumes |
|---|---|---|---|
| 001 | Staff, sessions, vendors, projects, history | Identity, permissions, directories, completion, search, audit | None |
| 002 | Timeline, delays, issues, schedules, prices | Flags, overlap, pricing | 001, 004 |
| 003 | Imports, documents | Import, document access, retention | 001, 006 |
| 004 | Links, sections, section assignments | Assignment status, progress, health, operational dashboard | 001, 002, 006 |
| 005 | None | Presentation | All |
| 006 | Client quotations to receipts, attachments | All client money | 001, 003 |
| 007 | Vendor commitments and payments (deferred) | All vendor money | 001, 003, 008, 009 |
| 008 | BOQs, vendor quotations (deferred) | Comparison and selection | 001, 003, 004, 009 |
| 009 | Tax rules (deferred) | All tax | 001, 006, 007, 008 |
| 010 | None | Analytics definitions (deferred) | 001, 002, 004, 006, later 007 to 009 |

A record has exactly one owning module. Others read it or ask the owner to act; they never hold a second copy.

## Shared entities

Vendor, project, staff member, project section, document and history entry keep one definition. "Quotation" alone is ambiguous, so documents say **client quotation** (006) or **vendor quotation** (008). "Purchase order" likewise: **client** (006) or **vendor** (007). "Agency" in the PRD means a vendor working on a project.

## Integration rules

1. **Permissions**: every route checks the session, then the role or record rule. A hidden control is not a control.
2. **Validation**: server schemas; errors use `{ message, code?, fields? }`.
3. **Time**: stored in UTC; business dates and "today" in India Standard Time.
4. **Money**: `DECIMAL(15,2)`, Indian rupees, exact. Floating point is never used for money.
5. **History**: each state change writes its history entry in the same transaction. A module names its events; 001 owns storage and reading.
6. **Concurrency**: state-dependent actions lock their parent record and refuse stale state.
7. **Append-only**: corrections are new entries. Enforced by code, by a source-scanning test, and (new) by the application's database rights.
8. **Archive**: flags, never deletion. An archived project is read-only except where a module says otherwise.

## Financial separation

- Client money (006) and vendor money (007) share no table, total, route or permission.
- 006 never links to a vendor. 007 never changes a client balance.
- 009 owns tax rules. 010 may show both sides as separate figures; a combined figure needs approval.
- Task prices (002) and indicative rates (001) are neither commitments nor payments.

## Cross-module workflows

| Workflow | Path |
|---|---|
| Enter an advance | Client finance receipt entry (003 journey) → 006 rules → 001 history → 004 tiles. The older advance-only route reaches the same rules, reviewers only |
| Remove a vendor from a project | 004 → 002 clears responsibility and archives schedules → 001 history |
| Assign a vendor to a section | 004 creates both assignments together |
| Complete or reopen a project | 001 history → completion date → 003 retention start |
| Attach a document to a receipt | 003 document → 006 attachment → both histories |
| Vendor quotation to payment (deferred) | 008 selection → 007 commitment → 007 payment; 009 supplies tax rules |

## Dashboard and search data

Dashboard figures are read live from owning modules and stored nowhere. Search covers vendor names and phones and project names and clients. Lists keep the `limit` and `offset` parameters and count headers.

## Error handling

400 fields, 401 sign in, 403 role, 404 missing, 409 state or conflict, 429 too many attempts (new), 500 plain message. Internal details are never returned.

## Performance and scale

One office, tens of staff, about 1,000 vendors and hundreds of projects. One application process. Directories load matching rows and page in memory today; database paging is used only if measurement fails VM-001-FR-030.

## Security boundaries

- Session cookie: HttpOnly, SameSite=Lax, Secure outside localhost, signed, 7 days, revocable.
- New: sign-in throttle, equal refusal work, other sessions ended on password change, security headers, restricted database rights.
- The application's database account can read and add everywhere, and update or delete only where the design needs it. Migrations use another account.
- File names from users are never used as paths.

## Deployment view

Reverse proxy with HTTPS → API process → PostgreSQL and file store, with the built web application served as static files by the proxy. Host and provider are undecided (DEC-15).
