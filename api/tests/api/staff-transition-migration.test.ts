import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { hashPassword } from '../../src/lib/passwords';
import { staffPhoneKey } from '../../src/lib/phone';
import { stampCreate } from '../../src/lib/audit';
import { resetDatabase } from '../helpers';

// VM-001 T005 (analysis K1): runs in CI on the guarded test database. Inserts staff rows as they were before the
// transition, runs the T004 migration's own SQL against them, and checks every SET-14 rule (spec section 15.1).
const TRANSITION_SQL = fs.readFileSync(
  path.join(__dirname, '..', '..', 'prisma', 'migrations', '20261202120100_staff_contact_transition', 'migration.sql'),
  'utf8',
);

type Legacy = { name: string; email: string; phone?: string | null; role?: 'ADMINISTRATOR' | 'OFFICE_TEAM' | 'ACCOUNTANT'; revoked?: boolean };

async function legacyStaff(rows: Legacy[]) {
  const ids = rows.map(() => randomUUID());
  const passwordHash = await hashPassword('password1');
  for (const [index, row] of rows.entries()) {
    const id = ids[index];
    // Written as Features 001 to 006 left them: no verified contact, no review flag.
    await prisma.staffUser.create({
      data: {
        id,
        name: row.name,
        email: row.email,
        phone: row.phone ?? null,
        role: row.role ?? 'OFFICE_TEAM',
        passwordHash,
        revokedAt: row.revoked ? new Date('2026-11-01T00:00:00Z') : null,
        createdById: ids[0],
        updatedById: ids[0],
      },
    });
  }
  return ids;
}

async function snapshot() {
  return prisma.staffUser.findMany({ orderBy: { id: 'asc' } });
}

async function runTransition() {
  await prisma.$executeRawUnsafe(TRANSITION_SQL);
}

describe('existing staff transition migration (SET-14; T004, T005)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('is one statement that writes no history and uses no new history action', () => {
    const code = TRANSITION_SQL.replace(/--.*$/gm, '').trim();
    expect(code.replace(/;\s*$/, '')).not.toContain(';');
    expect(code).not.toMatch(/history_entries|INSERT|DELETE/i);
  });

  it('keeps every account, with its id, name, email, role, password, revoked state, audit columns and sessions', async () => {
    const ids = await legacyStaff([
      { name: 'Asha Admin', email: 'asha@example.com', phone: '98765 43210', role: 'ADMINISTRATOR' },
      { name: 'Omar Office', email: 'omar@example.com', phone: null },
      { name: 'Ravi Revoked', email: 'ravi@example.com', phone: '91111 22222', revoked: true },
    ]);
    const session = await prisma.session.create({
      data: { id: randomUUID(), staffUserId: ids[0], expiresAt: new Date(Date.now() + 86_400_000), ...stampCreate(ids[0]) },
    });
    const before = await snapshot();

    await runTransition();

    const after = await snapshot();
    expect(after.map((row) => row.id)).toEqual(before.map((row) => row.id));
    for (const [index, row] of after.entries()) {
      const was = before[index];
      expect({ ...row, phoneNormalized: null, contactReviewRequired: false }).toEqual({ ...was, phoneNormalized: null, contactReviewRequired: false });
      expect(row.emailVerifiedAt).toBeNull();
      expect(row.phoneVerifiedAt).toBeNull();
      expect(row.mustChangePassword).toBe(false);
    }
    expect(after.find((row) => row.name === 'Ravi Revoked')!.revokedAt).toEqual(new Date('2026-11-01T00:00:00Z'));
    expect(await prisma.session.findUniqueOrThrow({ where: { id: session.id } })).toEqual(session);
  });

  it('normalises phones exactly as staffPhoneKey does, unverified, and flags only what cannot be normalised with certainty', async () => {
    const phones = ['98765 43210', '+91 98765-43211', '+44 20 7946 0958', '09876543212', '919876543213', '98765x43214', '', '   ', null];
    await legacyStaff(phones.map((phone, index) => ({ name: `Person ${index}`, email: `person${index}@example.com`, phone })));

    await runTransition();

    const after = await prisma.staffUser.findMany();
    for (const row of after) {
      expect(row.phoneNormalized).toBe(staffPhoneKey(row.phone));
      expect(row.phoneVerifiedAt).toBeNull();
      const blank = (row.phone ?? '').trim() === '';
      expect(row.contactReviewRequired).toBe(!blank && staffPhoneKey(row.phone) === null);
    }
    expect(after.find((row) => row.phone === '98765 43210')!.phoneNormalized).toBe('+919876543210');
    expect(after.find((row) => row.phone === '09876543212')!.contactReviewRequired).toBe(true);
  });

  it('flags every account sharing a normalised phone, merges nothing and assigns the phone to nobody', async () => {
    await legacyStaff([
      { name: 'First', email: 'first@example.com', phone: '98765 43210' },
      { name: 'Second', email: 'second@example.com', phone: '+91 98765-43210' },
      { name: 'Revoked sharer', email: 'third@example.com', phone: '9876543210', revoked: true },
      { name: 'Alone', email: 'alone@example.com', phone: '91111 22222' },
    ]);

    await runTransition();

    const after = await prisma.staffUser.findMany({ orderBy: { name: 'asc' } });
    expect(after).toHaveLength(4);
    const byName = Object.fromEntries(after.map((row) => [row.name, row]));
    for (const name of ['First', 'Second', 'Revoked sharer']) {
      expect(byName[name].contactReviewRequired).toBe(true);
      expect(byName[name].phoneNormalized).toBe('+919876543210');
      expect(byName[name].phoneVerifiedAt).toBeNull();
    }
    expect(byName.Alone.contactReviewRequired).toBe(false);
  });

  it('flags a malformed email and keeps it exactly as stored', async () => {
    await legacyStaff([
      { name: 'Good', email: 'good@example.com' },
      { name: 'Bad', email: 'not-an-email' },
    ]);

    await runTransition();

    const bad = await prisma.staffUser.findFirstOrThrow({ where: { name: 'Bad' } });
    expect(bad.email).toBe('not-an-email');
    expect(bad.emailVerifiedAt).toBeNull();
    expect(bad.contactReviewRequired).toBe(true);
    expect((await prisma.staffUser.findFirstOrThrow({ where: { name: 'Good' } })).contactReviewRequired).toBe(false);
  });

  it('leaves history exactly as it was', async () => {
    const [admin] = await legacyStaff([{ name: 'Asha Admin', email: 'asha@example.com', phone: '98765 43210', role: 'ADMINISTRATOR' }]);
    const project = await prisma.project.create({ data: { name: 'Lake House', status: 'PLANNED', ...stampCreate(admin) } });
    await prisma.historyEntry.create({ data: { projectId: project.id, action: 'CREATED', ...stampCreate(admin) } });
    const before = await prisma.historyEntry.findMany({ orderBy: { id: 'asc' } });

    await runTransition();

    expect(await prisma.historyEntry.findMany({ orderBy: { id: 'asc' } })).toEqual(before);
  });
});
