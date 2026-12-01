# Vendor-Management
Vendor and project management system for ICON (to learn SDD)

## Running the application

```powershell
npm.cmd run dev
```

`npm run dev` starts the Docker development database, applies pending Prisma migrations, and starts the API and web applications. It does not load sample data, and it never resets or overwrites existing data. It works only when `DATABASE_URL` in `.env` points to the local development database, `localhost:5432` (or `127.0.0.1:5432`), database `vendor`. Any other database stops it with an error before anything is migrated.

## Loading sample data

```powershell
npm.cmd run seed
```

`npm run seed` loads the fictional sample data into the local development database. Run `npm run dev` once first, so the database exists and is migrated. The command prints the host and database before seeding. Running it again adds nothing that already exists.

For any other database, the command refuses by default. To seed an isolated pilot or sample-data database:

1. Set `DATABASE_URL` to that database for this run only.
2. Name it exactly as `host:port/database`:

```powershell
npm.cmd run seed -- --target=pilot-db.example:5432/vendor_pilot
```

3. Read the warning, then type the database name when asked. The confirmation must be typed in an interactive terminal; there is no setting that skips it.

Test databases (`127.0.0.1:54329`, `postgres:5432`, or any name ending in `_test`) are never seeded. Never seed a database that holds real data: the seed reuses any project or vendor with a sample name or phone number, and the client advances it adds cannot be removed afterwards. Running `prisma db seed` directly is refused; use `npm run seed`.

## Running tests

The API tests delete everything in the database they run against, so they only run against a disposable test database:

- By default, an embedded PostgreSQL cluster the tests start themselves at `127.0.0.1:54329`, database `vendor_test`.
- In CI, the PostgreSQL service at `postgres:5432`, named by `TEST_DATABASE_URL`.

`DATABASE_URL` is ignored by the tests, so the development database in `.env` can never be used. The tests refuse to start unless the server is one of the two above and the database name ends in `_test`, and `resetDatabase()` checks the live connection again before deleting anything.

```powershell
npm.cmd test
```

## Backups

The application does not back itself up. Whoever runs production must set up backups outside the application.

A production backup must include both of these:

- **The PostgreSQL database** named by `DATABASE_URL`. It holds every record, including client advances, reversals, import history, and change history.
- **The `FILE_STORAGE_DIR` folder.** It holds the bytes of every uploaded document and costing sheet. The database stores only each file's name and storage key, so a document can be recovered only if its file is in this folder.

The two must form a matching pair. Back up the database first and the folder second. The application writes each uploaded file before it saves the file's database row, and it never deletes a stored file, so a folder copied after the database contains every file the database copy refers to. The folder may also hold a few extra files from uploads made in between; these are harmless.

Restore the database and the folder together, from the same pair. Restoring only one of them is not a recovery: a database without its folder lists documents that cannot be downloaded, and a folder without its database has no titles, owners, or links for its files.

The application has no way to delete a document. Archiving only hides a document from the default list, and its file stays in `FILE_STORAGE_DIR`. Keep backups so that every document and record stays recoverable for as long as the retention policy in `docs/prd.md` section 9.6 requires.

The uploaded import file itself is never stored. While a preview is open, its cell values are held in the database. They are cleared when the preview is confirmed or cancelled, or after it expires (on the next view, confirmation, cancellation, or upload), so a backup taken meanwhile can contain them. After confirmation, only the import results are kept.

The `docker-compose.yml` database is for local development. It is not a backup.
