import { describe, expect, it } from 'vitest';
import { ALLOWED_TEST_SERVERS } from '../api/tests/test-db-guard';
import {
  TEST_SERVERS,
  checkHeldMigrations,
  checkMigrateTarget,
  checkSeedTarget,
  confirmationMatches,
  describeDatabaseUrl,
} from './db-target.mjs';

// Pure checks only: no test here connects to any database.
const LOCAL = 'postgresql://vendor:secret@localhost:5432/vendor';
const PILOT = 'postgresql://vendor:secret@pilot-db.internal:5432/vendor_pilot';

describe('describeDatabaseUrl', () => {
  it('names host, port and database without credentials', () => {
    const target = describeDatabaseUrl(LOCAL);
    expect(target).toEqual({
      host: 'localhost',
      port: '5432',
      database: 'vendor',
      label: 'localhost:5432/vendor',
    });
    expect(target.label).not.toContain('secret');
  });

  it('defaults the port to 5432', () => {
    expect(describeDatabaseUrl('postgresql://u:p@localhost/vendor').port).toBe(
      '5432',
    );
  });

  it.each([
    undefined,
    '',
    'not a url',
    'mysql://u:p@localhost:5432/vendor',
    `${LOCAL}?host=/tmp`,
  ])('refuses %s', (url) => {
    expect(() => describeDatabaseUrl(url)).toThrow();
  });

  it.each([
    ['host=/tmp', 'host'],
    ['HOST=evil', 'host'],
    ['Host=evil', 'host'],
    ['hOsT=evil', 'host'],
    ['schema=other', 'schema'],
    ['SCHEMA=other', 'schema'],
    ['options=-c%20search_path%3Dother', 'options'],
    ['OPTIONS=-c%20search_path%3Dother', 'options'],
    ['sslmode=disable&Schema=other', 'schema'],
  ])('refuses the %s parameter in any case', (query, name) => {
    expect(() => describeDatabaseUrl(`${LOCAL}?${query}`)).toThrow(
      `DATABASE_URL must not carry a ${name} parameter.`,
    );
  });

  it('still reads a URL with other connection parameters', () => {
    expect(
      describeDatabaseUrl(`${LOCAL}?sslmode=disable&connection_limit=5`).label,
    ).toBe('localhost:5432/vendor');
  });
});

describe('checkMigrateTarget', () => {
  it.each([LOCAL, 'postgres://vendor:secret@127.0.0.1:5432/vendor'])(
    'allows the local development database %s',
    (url) => {
      expect(checkMigrateTarget(url).label).toMatch(/:5432\/vendor$/);
    },
  );

  it.each([
    PILOT,
    'postgresql://vendor:secret@localhost:5433/vendor',
    'postgresql://vendor:secret@localhost:5432/other',
    'postgresql://vendor:secret@127.0.0.1:54329/vendor_test',
    undefined,
  ])('refuses %s', (url) => {
    expect(() => checkMigrateTarget(url)).toThrow(
      /Refusing to migrate|DATABASE_URL/,
    );
  });
});

describe('checkSeedTarget', () => {
  it('seeds the local development database without an override', () => {
    expect(checkSeedTarget(LOCAL, undefined)).toMatchObject({
      override: false,
      target: { database: 'vendor' },
    });
  });

  it('refuses any other database without --target, naming the command to use', () => {
    expect(() => checkSeedTarget(PILOT, undefined)).toThrow(
      'npm run seed -- --target=pilot-db.internal:5432/vendor_pilot',
    );
  });

  it('refuses a --target that does not name the configured database exactly', () => {
    expect(() =>
      checkSeedTarget(PILOT, 'pilot-db.internal:5432/vendor'),
    ).toThrow(/Refusing to seed/);
    expect(() => checkSeedTarget(PILOT, 'vendor_pilot')).toThrow(
      /Refusing to seed/,
    );
  });

  it.each(['HOST=evil', 'schema=other', 'OPTIONS=-c%20x'])(
    'refuses a %s parameter for dev and seed, even with --target',
    (query) => {
      expect(() => checkMigrateTarget(`${LOCAL}?${query}`)).toThrow(
        /must not carry/,
      );
      expect(() => checkSeedTarget(`${LOCAL}?${query}`, undefined)).toThrow(
        /must not carry/,
      );
      expect(() =>
        checkSeedTarget(
          `${PILOT}?${query}`,
          'pilot-db.internal:5432/vendor_pilot',
        ),
      ).toThrow(/must not carry/);
    },
  );

  it('allows another database only when --target names it exactly, marked as an override', () => {
    expect(
      checkSeedTarget(PILOT, 'pilot-db.internal:5432/vendor_pilot'),
    ).toMatchObject({ override: true });
  });

  it.each([
    [
      'postgresql://vendor:secret@127.0.0.1:54329/vendor_test',
      '127.0.0.1:54329/vendor_test',
    ],
    [
      'postgresql://vendor:secret@postgres:5432/anything',
      'postgres:5432/anything',
    ],
    [
      'postgresql://vendor:secret@pilot-db.internal:5432/vendor_test',
      'pilot-db.internal:5432/vendor_test',
    ],
  ])(
    'never seeds a test database, even with --target: %s',
    (url, requested) => {
      expect(() => checkSeedTarget(url, requested)).toThrow(
        'test databases are never seeded',
      );
    },
  );

  it('keeps its test servers equal to the test database guard', () => {
    expect(TEST_SERVERS).toEqual(ALLOWED_TEST_SERVERS);
  });
});

describe('confirmationMatches', () => {
  const target = describeDatabaseUrl(PILOT);

  it('accepts exactly the database name', () => {
    expect(confirmationMatches('vendor_pilot', target)).toBe(true);
    expect(confirmationMatches('  vendor_pilot\n', target)).toBe(true);
  });

  it.each([
    '',
    'yes',
    'VENDOR_PILOT',
    'pilot-db.internal:5432/vendor_pilot',
    undefined,
  ])('refuses %s', (answer) => {
    expect(confirmationMatches(answer, target)).toBe(false);
  });
});

// VM-002: a held migration never reaches the development database through npm run dev.
describe('checkHeldMigrations', () => {
  const held = ['20261203120000_milestones_tasks', '20261203120100_legacy_timeline_to_milestones'];

  it('refuses while a held migration folder is present, naming it', () => {
    expect(() => checkHeldMigrations(['20261202120200_history_invitation_target', '20261203120000_milestones_tasks'], held)).toThrow(
      /Refusing to migrate: 20261203120000_milestones_tasks is held for Product Owner approval/,
    );
  });

  it('allows migrating when no held migration is present', () => {
    expect(() => checkHeldMigrations(['20261202120200_history_invitation_target'], held)).not.toThrow();
    expect(() => checkHeldMigrations(['20261203120000_milestones_tasks'], [])).not.toThrow();
  });

  // The Product Owner released both VM-002 migrations on 2026-12-03 (specs/002-timelines-delays/dev-migration-plan.md).
  it('holds nothing once the Product Owner has released the VM-002 migrations', async () => {
    const { default: file } = await import('./held-migrations.json', { with: { type: 'json' } });
    expect(file.held).toEqual([]);
  });
});
