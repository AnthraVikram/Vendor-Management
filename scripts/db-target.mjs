// Which database `npm run dev` may migrate and `npm run seed` may seed. Pure checks: nothing here connects.

// The docker-compose development database (docker-compose.yml), the only default target.
export const LOCAL_DEV_HOSTS = ['localhost', '127.0.0.1'];
export const LOCAL_DEV_PORT = '5432';
export const LOCAL_DEV_DATABASE = 'vendor';

// Servers reserved for tests by api/tests/test-db-guard.ts (a test keeps the two lists equal). Never seeded.
export const TEST_SERVERS = ['127.0.0.1:54329', 'postgres:5432'];

const REFUSED_PARAMETERS = ['host', 'schema', 'options'];

// Reads a DATABASE_URL into host, port and database. The label never contains credentials.
export function describeDatabaseUrl(url) {
  let parsed;
  try {
    parsed = new URL(url ?? '');
  } catch {
    throw new Error('DATABASE_URL is missing or cannot be read.');
  }
  if (parsed.protocol !== 'postgresql:' && parsed.protocol !== 'postgres:') {
    throw new Error('DATABASE_URL must be a postgresql:// URL.');
  }
  // host could redirect the connection (for example to a socket); schema and options could change the schema or
  // connection behaviour. Refused in any letter case.
  for (const key of parsed.searchParams.keys()) {
    if (REFUSED_PARAMETERS.includes(key.toLowerCase())) {
      throw new Error(
        `DATABASE_URL must not carry a ${key.toLowerCase()} parameter.`,
      );
    }
  }
  const host = parsed.hostname;
  const port = parsed.port || '5432';
  const database = decodeURIComponent(parsed.pathname.slice(1));
  return { host, port, database, label: `${host}:${port}/${database}` };
}

export function isLocalDevDatabase(target) {
  return (
    LOCAL_DEV_HOSTS.includes(target.host) &&
    target.port === LOCAL_DEV_PORT &&
    target.database === LOCAL_DEV_DATABASE
  );
}

const LOCAL_LABEL = `localhost:${LOCAL_DEV_PORT}/${LOCAL_DEV_DATABASE}`;

// `npm run dev` migrates only the local development database. There is no override.
export function checkMigrateTarget(url) {
  const target = describeDatabaseUrl(url);
  if (!isLocalDevDatabase(target)) {
    throw new Error(
      `Refusing to migrate ${target.label}: npm run dev only migrates the local development database ${LOCAL_LABEL}.`,
    );
  }
  return target;
}

// VM-002: migrations held for Product Owner approval (scripts/held-migrations.json) stop `npm run dev` before it migrates,
// so a restart can never apply them to the development database unapproved. Pure: takes the folder names it is given.
export function checkHeldMigrations(migrationNames, held) {
  const present = migrationNames.filter((name) => held.includes(name));
  if (present.length > 0) {
    throw new Error(
      `Refusing to migrate: ${present.join(', ')} ${present.length === 1 ? 'is' : 'are'} held for Product Owner approval before reaching the development database (scripts/held-migrations.json). npm run dev did not start.`,
    );
  }
}

// `npm run seed` seeds the local development database by default. Any other database needs --target naming it
// exactly (host:port/database), and is still refused if it is a test database.
export function checkSeedTarget(url, requestedTarget) {
  const target = describeDatabaseUrl(url);
  if (isLocalDevDatabase(target)) return { target, override: false };
  if (
    TEST_SERVERS.includes(`${target.host}:${target.port}`) ||
    target.database.endsWith('_test')
  ) {
    throw new Error(
      `Refusing to seed ${target.label}: test databases are never seeded.`,
    );
  }
  if (requestedTarget !== target.label) {
    throw new Error(
      `Refusing to seed ${target.label}: only the local development database ${LOCAL_LABEL} is seeded by default. ` +
        `For an isolated pilot or sample-data database, run: npm run seed -- --target=${target.label}`,
    );
  }
  return { target, override: true };
}

// The typed confirmation for an override must be exactly the database name.
export function confirmationMatches(answer, target) {
  return (answer ?? '').trim() === target.database;
}
