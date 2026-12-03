# Development database migration plan: VM-002

**Status**: approved and carried out on 2026-12-03; every check passed and no rollback was needed. The record is in [migration-report.md](migration-report.md).
**Scope**: the local development database only (`vendor` on the Docker server `vendor-management-db-1`, `localhost:5432`). Never production, never the pilot.
**Migrations**: `20261203120000_milestones_tasks` (additive schema) and `20261203120100_legacy_timeline_to_milestones` (legacy conversion). Rehearsed on a copy on 2026-12-03 without error ([migration-report.md](migration-report.md)); the Product Owner accepted both reconciliation outcomes.

## Readiness checks (2026-12-03)

| Check | Result |
|---|---|
| Report and evidence preserved | `migration-report.md` and `rehearsal-evidence/` (fingerprints, summary, Prisma output, scripts) are in the working tree, not git-ignored, not yet committed |
| Guard | `npm run dev` refuses both held migrations before Docker or Prisma (`scripts/held-migrations.json`) |
| Original development database | Identical to the pre-rehearsal fingerprint in all 45 tables; 9 migrations; no VM-002 table |
| Rehearsal database | `vendor_vm002_rehearsal` (oid 44004) kept, separate from `vendor` (oid 16384); 11 migrations, 8 milestones, 8 tasks, 1 flag |
| Existing backups | None found in the database container; nothing will be overwritten |
| Disk space | 954 GB free on the database volume; the database is 17 MB |

The guard covers `npm run dev` only. Running `npm run prisma:deploy -w api` directly would bypass it; nobody should run it before approval.

## Expected downtime

About 5 minutes of the local development app being stopped. The backup, its test restore and both migrations each take seconds at 17 MB; most of the time is stopping and starting the dev servers and the checks. Nobody else uses this database.

## Steps (each run only after approval)

1. **Stop the development servers.** Press Ctrl+C in the terminal running `npm run dev`. Check that no connection to `vendor` remains apart from the checking session (`SELECT count(*) FROM pg_stat_activity WHERE datname = 'vendor'`).
2. **Fingerprint the database** with `rehearsal-evidence/fingerprint.sql` in a read-only transaction. If it differs from `original-fingerprint-recheck.txt`, staff changed data since the rehearsal: report that before going on, because the expected counts below may differ.
3. **Back up.** Run `pg_dump -Fc` of `vendor` to a new file outside the repository, `%USERPROFILE%\vendor-db-backups\vendor-pre-vm002-<date>-<time>.dump`. Refuse to continue if the file name already exists, so no backup is ever overwritten.
4. **Verify the backup.**
   - `pg_restore --list` reads the file without error.
   - Restore it into a new database, `vendor_backup_check_vm002`, and fingerprint it: it must match step 2 exactly.
   - Keep that database until the Product Owner authorises its removal.
5. **Release the hold.** Remove both names from `scripts/held-migrations.json`, and update `scripts/db-target.test.mjs`, which checks the list, in the same change.
6. **Migrate.** Check that `DATABASE_URL` in `.env` names `localhost:5432/vendor`, then run `npm run prisma:deploy -w api` once and keep its output. Expected: both migrations applied, "All migrations have been successfully applied".
7. **Regenerate the Prisma client** in `api/`: `npx prisma generate`. The running dev server held the engine file, so the client was installed beside it during development; this regenerates it properly.
8. **Post-migration checks** (read-only):
   - `prisma migrate status` reports 11 migrations and nothing pending.
   - Every pre-existing table equals step 2 in its original columns (`rehearsal-evidence/rehearsal.py` compares against `vendor_backup_check_vm002`); the only change is 2 rows in `_prisma_migrations`.
   - If step 2 matched, the counts match the rehearsal: 8 milestones, 6 vendor assignments, 8 tasks (3 Not Started, 3 In Progress, 2 Done), 8 MIGRATED status entries, 2 schedules linked, 1 flag (Studio Fit-out · Wardrobes), 0 active items unconverted.
9. **Restart and smoke-test.** Run `npm run dev`, which now migrates nothing because nothing is pending. Then open Lake House and check:
   - the Board columns;
   - List and timeline, with the earlier records opening read-only;
   - Hill Villa's Final electrical inspection at Not Started;
   - the Studio Fit-out Wardrobes schedule showing "No milestone (earlier schedule)".

   No task is moved and nothing is written during these checks.
10. **Record** the backup file name, its size and checksum, the outputs and the check results in `migration-report.md`.

## Rollback and recovery

Neither migration has a reverse script. The schema change is additive and the conversion only adds rows (plus a milestone link on two schedules), so recovery restores the verified backup. Nothing is dropped.

**Trigger**: an error in step 6, a mismatch in step 8, or the app failing in step 9.

**Recovery**: these steps touch the development database, so each needs the Product Owner's go-ahead at the time.
1. Stop the development servers.
2. Set the failed database aside, keeping it: `ALTER DATABASE vendor RENAME TO vendor_vm002_failed_<date>`.
3. Create an empty `vendor` database and `pg_restore` the step 3 backup into it.
4. Fingerprint it; it must equal step 2.
5. Put both names back in `scripts/held-migrations.json`.
6. The VM-002 code needs the new tables, so the app runs again on the restored database only from the VM-005 branch, with nothing migrated. Switching branches also needs approval.
7. Report the failure and its cause before any retry.

If step 6 stops part-way, Prisma records the failed migration in `_prisma_migrations`. Do not "resolve" it or re-run; recover as above.

## Restarts and generation, in short

- Stop `npm run dev` before step 3: it holds connections and the Prisma engine file.
- Run `npx prisma generate` in `api/` after migrating (step 7).
- Start `npm run dev` again afterwards. The web app needs no build; the browser picks up the new pages on reload.

## Clean-up after approval

The rehearsal copy `vendor_vm002_rehearsal` and the backup check `vendor_backup_check_vm002` stay until the Product Owner authorises their removal. The backup file is never deleted by this plan.
