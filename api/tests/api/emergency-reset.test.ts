import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { stampCreate } from '../../src/lib/audit';
import { sentMessages } from '../../src/lib/delivery';
import { emergencyContactCorrection, emergencyPasswordReset } from '../../src/lib/emergency-recovery';
import { parseEmergencyArgs } from '../../scripts/emergency-reset';
import { createUser, lastCode, resetDatabase, signIn } from '../helpers';

// VM-001 T032: the operator-only emergency procedure (section 15.1; DEC-24(a), DEC-25.4, DEC-26, DEC-27, SET-20; FR-072).
const AUTHORISED = 'Priya Shah, recovery custodian';
const REASON = 'Sole Administrator lost access to registered email';

describe('emergency recovery (operator script)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('resets an Administrator\'s password: temporary password, forced change, every session ended, history under ICON Emergency Recovery (DEC-25.4, DEC-27, FR-072)', async () => {
    const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
    const open = await signIn('admin@example.com');
    const before = await prisma.staffUser.findUniqueOrThrow({ where: { id: admin.id } });
    const staffCount = await prisma.staffUser.count();

    const { temporaryPassword } = await emergencyPasswordReset(prisma, { account: 'ADMIN@example.com', reason: REASON, authorisedBy: AUTHORISED });
    expect(temporaryPassword.length).toBeGreaterThanOrEqual(16);

    expect((await open.client.get('/api/auth/me')).status).toBe(401);
    const after = await prisma.staffUser.findUniqueOrThrow({ where: { id: admin.id } });
    expect(after.mustChangePassword).toBe(true);
    expect(after.passwordHash).not.toBe(before.passwordHash);
    expect(after.passwordHash).not.toContain(temporaryPassword);
    // The row's audit columns are not re-attributed to anyone: the emergency is recorded in history only.
    expect(after.updatedById).toBe(before.updatedById);
    expect(await prisma.staffUser.count()).toBe(staffCount);

    const entry = await prisma.historyEntry.findFirstOrThrow({ where: { staffUserId: admin.id } });
    expect(entry).toMatchObject({ action: 'EMERGENCY_PASSWORD_RESET', systemActor: 'ICON_EMERGENCY_RECOVERY', createdById: null, updatedById: null });
    expect(entry.details).toEqual({ authorised_by: AUTHORISED, reason: REASON });
    expect(JSON.stringify(entry)).not.toContain(temporaryPassword);

    const { client, response } = await signIn('admin@example.com', temporaryPassword);
    expect(response.body.mode).toBe('PASSWORD_CHANGE_REQUIRED');
    expect((await client.get('/api/vendors')).status).toBe(403);
    expect((await client.post('/api/auth/password').send({ current_password: temporaryPassword, new_password: 'my-own-password' })).status).toBe(200);
    expect((await client.get('/api/vendors')).status).toBe(200);
  });

  it('corrects an Administrator\'s contact: saved unverified, code sent to the new contact, active only after the Administrator verifies it (DEC-24(a), SET-20)', async () => {
    const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
    await emergencyContactCorrection(prisma, { account: admin.id, kind: 'MOBILE', value: '98765 43210', reason: REASON, authorisedBy: AUTHORISED });
    expect(sentMessages()).toEqual([expect.objectContaining({ to: '+919876543210', purpose: 'CONTACT_VERIFICATION' })]);
    expect(await prisma.staffUser.findUniqueOrThrow({ where: { id: admin.id } })).toMatchObject({ phoneNormalized: null, phoneVerifiedAt: null });

    const entry = await prisma.historyEntry.findFirstOrThrow({ where: { staffUserId: admin.id } });
    expect(entry).toMatchObject({ action: 'EMERGENCY_CONTACT_CORRECTION', systemActor: 'ICON_EMERGENCY_RECOVERY', createdById: null, details: { authorised_by: AUTHORISED, reason: REASON } });

    const { client } = await signIn('admin@example.com');
    expect((await client.post('/api/auth/contacts/verify').send({ code: lastCode('+919876543210') })).status).toBe(200);
    expect((await signIn('9876543210')).response.status).toBe(200);
  });

  it('refuses a non-Administrator, a revoked account, an unknown account, a missing reason or custodian, and a contact another account holds', async () => {
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM' });
    const gone = await createUser({ email: 'gone@example.com', revoked: true });
    const admin = await createUser({ email: 'admin@example.com' });
    await expect(emergencyPasswordReset(prisma, { account: office.id, reason: REASON, authorisedBy: AUTHORISED })).rejects.toThrow(/Administrator/);
    await expect(emergencyPasswordReset(prisma, { account: gone.id, reason: REASON, authorisedBy: AUTHORISED })).rejects.toThrow(/revoked/);
    await expect(emergencyPasswordReset(prisma, { account: 'nobody@example.com', reason: REASON, authorisedBy: AUTHORISED })).rejects.toThrow(/No staff account/);
    await expect(emergencyPasswordReset(prisma, { account: admin.id, reason: ' ', authorisedBy: AUTHORISED })).rejects.toThrow(/reason/);
    await expect(emergencyPasswordReset(prisma, { account: admin.id, reason: REASON, authorisedBy: '' })).rejects.toThrow(/custodian/);
    await expect(emergencyContactCorrection(prisma, { account: admin.id, kind: 'EMAIL', value: 'office@example.com', reason: REASON, authorisedBy: AUTHORISED })).rejects.toThrow(/another staff account/);
    expect(await prisma.historyEntry.count()).toBe(0);
    expect(sentMessages()).toEqual([]);
  });

  it('keeps every other history event attributed to staff (constitution III)', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    await prisma.session.create({ data: { id: randomUUID(), staffUserId: admin.id, expiresAt: new Date(Date.now() + 60_000), ...stampCreate(admin.id) } });
    await emergencyPasswordReset(prisma, { account: admin.id, reason: REASON, authorisedBy: AUTHORISED });
    expect(await prisma.historyEntry.count({ where: { systemActor: { not: null }, action: { notIn: ['EMERGENCY_PASSWORD_RESET', 'EMERGENCY_CONTACT_CORRECTION'] } } })).toBe(0);
  });

  it('reads the command line, requiring the account, action, reason and custodian', () => {
    expect(parseEmergencyArgs(['--account', 'admin@example.com', '--action', 'password', '--reason', 'Lost', '--authorised-by', 'Custodian'])).toEqual({
      action: 'password',
      account: 'admin@example.com',
      reason: 'Lost',
      authorisedBy: 'Custodian',
    });
    expect(parseEmergencyArgs(['--account', 'a', '--action', 'contact', '--kind', 'EMAIL', '--value', 'x@example.com', '--reason', 'r', '--authorised-by', 'c'])).toMatchObject({
      action: 'contact',
      kind: 'EMAIL',
      value: 'x@example.com',
    });
    expect(() => parseEmergencyArgs(['--account', 'a', '--action', 'password', '--reason', 'r'])).toThrow(/--authorised-by/);
    expect(() => parseEmergencyArgs(['--account', 'a', '--action', 'delete', '--reason', 'r', '--authorised-by', 'c'])).toThrow(/--action/);
    expect(() => parseEmergencyArgs(['--account', 'a', '--action', 'contact', '--reason', 'r', '--authorised-by', 'c'])).toThrow(/--kind/);
  });
});
