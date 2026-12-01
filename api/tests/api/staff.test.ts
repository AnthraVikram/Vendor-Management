import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { sentMessages } from '../../src/lib/delivery';
import { app, createUser, lastCode, resetDatabase, signIn } from '../helpers';

// VM-001 US-05 (T028, T030, T031): FR-024, FR-034 to FR-041; SET-21, SET-22, SET-24; DEC-24(b); AUD-15.7.
type Session = Awaited<ReturnType<typeof signIn>>;

describe('managing staff access (US-05)', () => {
  let asAdmin: Session;
  let adminId: string;
  beforeEach(async () => {
    await resetDatabase();
    adminId = (await createUser({ email: 'admin@example.com', name: 'Asha Admin' })).id;
    asAdmin = await signIn('admin@example.com');
  });

  it('lists accounts and invitations with their statuses and marks (US-05 3; FR-036; AUD-15.7)', async () => {
    await createUser({ email: 'active@example.com', role: 'OFFICE_TEAM', actorId: adminId });
    await createUser({ email: 'gone@example.com', role: 'OFFICE_TEAM', revoked: true, actorId: adminId });
    await createUser({ email: 'waiting@example.com', role: 'ACCOUNTANT', verified: false, actorId: adminId });
    await createUser({ email: 'forced@example.com', role: 'ACCOUNTANT', mustChangePassword: true, actorId: adminId });
    const pending = (await asAdmin.client.post('/api/staff/invitations').send({ contact_kind: 'EMAIL', contact: 'p@example.com', role: 'OFFICE_TEAM' })).body;
    const lapsed = (await asAdmin.client.post('/api/staff/invitations').send({ contact_kind: 'EMAIL', contact: 'e@example.com', role: 'OFFICE_TEAM' })).body;
    await prisma.staffInvitation.update({ where: { id: lapsed.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const old = (await asAdmin.client.post('/api/staff/invitations').send({ contact_kind: 'EMAIL', contact: 'r@example.com', role: 'OFFICE_TEAM' })).body;
    await asAdmin.client.post(`/api/staff/invitations/${old.id}/replace`);
    const withdrawn = (await asAdmin.client.post('/api/staff/invitations').send({ contact_kind: 'MOBILE', contact: '93333 44444', role: 'OFFICE_TEAM' })).body;
    await asAdmin.client.post(`/api/staff/invitations/${withdrawn.id}/revoke`);

    const listed = await asAdmin.client.get('/api/staff');
    expect(listed.status).toBe(200);
    const account = (email: string) => listed.body.accounts.find((row: { email: string }) => row.email === email);
    expect(account('active@example.com')).toMatchObject({ status: 'ACTIVE', marks: [], email_verified: true });
    expect(account('gone@example.com')).toMatchObject({ status: 'REVOKED', revoked: true });
    expect(account('waiting@example.com')).toMatchObject({ status: 'ACTIVE', marks: ['AWAITING_VERIFICATION'] });
    expect(account('forced@example.com').marks).toEqual(['PASSWORD_CHANGE_REQUIRED']);
    const invitation = (id: string) => listed.body.invitations.find((row: { id: string }) => row.id === id);
    expect(invitation(pending.id)).toMatchObject({ status: 'PENDING', invited_by: { id: adminId, name: 'Asha Admin' } });
    expect(invitation(lapsed.id).status).toBe('EXPIRED');
    expect(invitation(old.id).status).toBe('REPLACED');
    expect(invitation(withdrawn.id).status).toBe('REVOKED');
    expect(listed.body.needs_attention).toEqual([account('waiting@example.com').id]);
    expect(JSON.stringify(listed.body)).not.toMatch(/password_?hash|\$2[aby]\$|code_?hmac/i);
  });

  it('revokes an account: its sessions end at once, its records keep its name, and restoring brings no session back (US-05 4 to 6; FR-037, FR-038)', async () => {
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', name: 'Omar Office', actorId: adminId });
    const asOffice = await signIn('office@example.com');
    const vendor = await asOffice.client.post('/api/vendors').send({ name: 'Mehta', phone: '9000000001', category_ids: [(await prisma.category.create({ data: { name: 'Tiles', createdById: adminId, updatedById: adminId } })).id] });
    expect(vendor.status).toBe(201);

    expect((await asAdmin.client.patch(`/api/staff/${office.id}`).send({ revoked: true })).status).toBe(200);
    expect((await asOffice.client.get('/api/vendors')).status).toBe(401);
    expect((await prisma.vendor.findUniqueOrThrow({ where: { id: vendor.body.id } })).createdById).toBe(office.id);

    expect((await asAdmin.client.patch(`/api/staff/${office.id}`).send({ revoked: false })).status).toBe(200);
    expect((await asOffice.client.get('/api/vendors')).status).toBe(401);
    expect((await signIn('office@example.com')).response.status).toBe(200);
  });

  it('changes another person\'s role, never one\'s own, and refuses a name or phone change by an Administrator (US-05 7, 14; FR-024; SET-24)', async () => {
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', name: 'Omar Office', actorId: adminId });
    expect((await asAdmin.client.patch(`/api/staff/${office.id}`).send({ role: 'ACCOUNTANT' })).body.role).toBe('ACCOUNTANT');
    const own = await asAdmin.client.patch(`/api/staff/${adminId}`).send({ role: 'OFFICE_TEAM' });
    expect(own.status).toBe(403);
    expect(own.body.code).toBe('OWN_ROLE');
    for (const body of [{ name: 'Renamed' }, { phone: '98765 43210' }, { email: 'x@example.com' }]) {
      expect((await asAdmin.client.patch(`/api/staff/${office.id}`).send(body)).status).toBe(400);
    }
    expect(await prisma.staffUser.findUniqueOrThrow({ where: { id: office.id } })).toMatchObject({ name: 'Omar Office', phone: null, email: 'office@example.com' });

    const asOffice = await signIn('office@example.com');
    expect((await asOffice.client.patch('/api/auth/profile').send({ name: 'Omar O.' })).body.name).toBe('Omar O.');
  });

  it('corrects another person\'s contact: saved unverified, active only after that person\'s code, never marked verified (DEC-24(b); FR-034)', async () => {
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', actorId: adminId });
    const sent = await asAdmin.client.post(`/api/staff/${office.id}/contacts`).send({ kind: 'MOBILE', value: '98765 43210' });
    expect(sent.status).toBe(202);
    expect(sentMessages()).toEqual([expect.objectContaining({ to: '+919876543210', purpose: 'CONTACT_VERIFICATION' })]);
    expect(await prisma.staffUser.findUniqueOrThrow({ where: { id: office.id } })).toMatchObject({ phoneNormalized: null, phoneVerifiedAt: null });
    expect((await asAdmin.client.patch(`/api/staff/${office.id}`).send({ phone_verified: true })).status).toBe(400);
    expect((await signIn('9876543210')).response.status).toBe(401);

    const asOffice = await signIn('office@example.com');
    expect((await asOffice.client.post('/api/auth/contacts/verify').send({ code: lastCode('+919876543210') })).status).toBe(200);
    expect((await signIn('9876543210')).response.status).toBe(200);

    const entry = await prisma.historyEntry.findFirstOrThrow({ where: { staffUserId: office.id, action: 'CONTACT_CORRECTED' } });
    expect(entry).toMatchObject({ createdById: adminId, details: { kind: 'MOBILE', value: '+919876543210', verified: false } });
  });

  it('refuses a correction to one\'s own contact, to a revoked account, or to a contact another account holds (DEC-24(b); AUD-15.6; FR-031)', async () => {
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', actorId: adminId });
    const gone = await createUser({ email: 'gone@example.com', role: 'OFFICE_TEAM', revoked: true, actorId: adminId });
    expect((await asAdmin.client.post(`/api/staff/${adminId}/contacts`).send({ kind: 'EMAIL', value: 'new@example.com' })).status).toBe(403);
    expect((await asAdmin.client.post(`/api/staff/${gone.id}/contacts`).send({ kind: 'EMAIL', value: 'new@example.com' })).status).toBe(409);
    const taken = await asAdmin.client.post(`/api/staff/${office.id}/contacts`).send({ kind: 'EMAIL', value: 'gone@example.com' });
    expect(taken.status).toBe(409);
    expect(taken.body.code).toBe('CONTACT_IN_USE');
    expect(sentMessages()).toEqual([]);
  });

  it('records role changes, revocation, restoration and resets in history without secrets (FR-041; DEC-20)', async () => {
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', actorId: adminId });
    await asAdmin.client.patch(`/api/staff/${office.id}`).send({ role: 'ACCOUNTANT' });
    await asAdmin.client.patch(`/api/staff/${office.id}`).send({ revoked: true });
    await asAdmin.client.patch(`/api/staff/${office.id}`).send({ revoked: false, password: 'secret-new-password' });
    const entries = await prisma.historyEntry.findMany({ where: { staffUserId: office.id }, orderBy: { createdAt: 'asc' } });
    expect(entries.map((entry) => entry.action)).toEqual(['ROLE_CHANGED', 'REVOKED', 'RESTORED', 'PASSWORD_RESET']);
    expect(entries[0].changes).toEqual({ role: { from: 'OFFICE_TEAM', to: 'ACCOUNTANT' } });
    for (const entry of entries) {
      expect(entry.createdById).toBe(adminId);
      expect(JSON.stringify(entry)).not.toContain('secret-new-password');
    }
  });

  it('refuses every staff-management route to Office Team and Accountants, and to signed-out requests (US-05 9; SC-001)', async () => {
    const target = await createUser({ email: 'target@example.com', role: 'OFFICE_TEAM', actorId: adminId });
    const invitation = (await asAdmin.client.post('/api/staff/invitations').send({ contact_kind: 'EMAIL', contact: 'p@example.com', role: 'OFFICE_TEAM' })).body;
    for (const role of ['OFFICE_TEAM', 'ACCOUNTANT'] as const) {
      const email = `${role.toLowerCase()}@example.com`;
      await createUser({ email, role, actorId: adminId });
      const { client } = await signIn(email);
      const calls = [
        client.get('/api/staff'),
        client.post('/api/staff/invitations').send({ contact_kind: 'EMAIL', contact: 'z@example.com', role: 'OFFICE_TEAM' }),
        client.post(`/api/staff/invitations/${invitation.id}/replace`),
        client.post(`/api/staff/invitations/${invitation.id}/revoke`),
        client.patch(`/api/staff/${target.id}`).send({ revoked: true }),
        client.patch(`/api/staff/${target.id}`).send({ password: 'password9' }),
        client.post(`/api/staff/${target.id}/contacts`).send({ kind: 'EMAIL', value: 'z@example.com' }),
      ];
      for (const response of await Promise.all(calls)) expect(response.status).toBe(403);
    }
    for (const response of [await request(app).get('/api/staff'), await request(app).post(`/api/staff/${target.id}/contacts`).send({ kind: 'EMAIL', value: 'z@example.com' })]) {
      expect(response.status).toBe(401);
    }
    expect(await prisma.staffUser.findUniqueOrThrow({ where: { id: target.id } })).toMatchObject({ revokedAt: null });
  });
});
