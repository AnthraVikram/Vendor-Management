import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { sentMessages } from '../../src/lib/delivery';
import { app, createUser, lastCode, resetDatabase, signIn } from '../helpers';

// VM-001 US-01 and US-05 invitations (spec §11; FR-001 to FR-010; SET-21, SET-22; analysis U2, U3/PO-8; note G3).
type Session = Awaited<ReturnType<typeof signIn>>;
const GENERIC = /code is not valid/i;

async function admin(): Promise<Session> {
  await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  return signIn('admin@example.com');
}

function invite(session: Session, body: Record<string, string>) {
  return session.client.post('/api/staff/invitations').send(body);
}

const verify = (contact: string, code: string) => request(app).post('/api/auth/invitations/verify').send({ contact, code });
const resend = (contact: string) => request(app).post('/api/auth/invitations/resend').send({ contact });
const complete = (completion: string, name = 'Nina New', password = 'a-good-password') =>
  request(app).post('/api/auth/invitations/complete').send({ completion, name, password });

async function challengeOf(invitationId: string) {
  return prisma.otpChallenge.findFirstOrThrow({ where: { invitationId, invalidatedAt: null }, orderBy: { createdAt: 'desc' } });
}

describe('invitations (US-01, US-05)', () => {
  let asAdmin: Session;
  beforeEach(async () => {
    await resetDatabase();
    asAdmin = await admin();
  });

  it('invites by email: the code goes by email to that address, and the invitation is pending for 7 days', async () => {
    const response = await invite(asAdmin, { contact_kind: 'EMAIL', contact: ' Nina@Example.com ', role: 'OFFICE_TEAM' });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ contact_kind: 'EMAIL', contact_value: 'nina@example.com', role: 'OFFICE_TEAM', status: 'PENDING' });
    const days = (Date.parse(response.body.expires_at) - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.99);
    expect(days).toBeLessThanOrEqual(7);
    expect(sentMessages()).toEqual([expect.objectContaining({ channel: 'EMAIL', to: 'nina@example.com', purpose: 'INVITATION' })]);
  });

  it('invites by mobile: the code goes by SMS to the normalised number', async () => {
    const response = await invite(asAdmin, { contact_kind: 'MOBILE', contact: '98765 43210', role: 'ACCOUNTANT' });
    expect(response.status).toBe(201);
    expect(response.body.contact_value).toBe('+919876543210');
    expect(sentMessages()).toEqual([expect.objectContaining({ channel: 'SMS', to: '+919876543210', purpose: 'INVITATION' })]);
  });

  it('needs a valid contact and exactly one approved role', async () => {
    expect((await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'not-an-email', role: 'OFFICE_TEAM' })).status).toBe(400);
    expect((await invite(asAdmin, { contact_kind: 'MOBILE', contact: '12345', role: 'OFFICE_TEAM' })).status).toBe(400);
    expect((await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OWNER' })).status).toBe(400);
    expect((await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com' })).status).toBe(400);
    expect(sentMessages()).toEqual([]);
  });

  it('refuses a contact any staff account already holds, verified, unverified or revoked, moving nothing (PO-8)', async () => {
    await createUser({ email: 'verified@example.com', role: 'OFFICE_TEAM' });
    await createUser({ email: 'legacy@example.com', role: 'OFFICE_TEAM', verified: false, phone: '91111 22222' });
    await createUser({ email: 'gone@example.com', role: 'OFFICE_TEAM', revoked: true });
    const before = await prisma.staffUser.findMany({ orderBy: { id: 'asc' } });
    for (const [contact_kind, contact] of [['EMAIL', 'verified@example.com'], ['EMAIL', 'LEGACY@example.com'], ['EMAIL', 'gone@example.com'], ['MOBILE', '+91 91111-22222']]) {
      const response = await invite(asAdmin, { contact_kind, contact, role: 'OFFICE_TEAM' });
      expect(response.status).toBe(409);
      expect(response.body.code).toBe('CONTACT_IN_USE');
      expect(response.body.message).toMatch(/already belongs to a staff account/i);
    }
    expect(await prisma.staffInvitation.count()).toBe(0);
    expect(sentMessages()).toEqual([]);
    expect(await prisma.staffUser.findMany({ orderBy: { id: 'asc' } })).toEqual(before);
  });

  it('keeps one pending invitation per contact', async () => {
    expect((await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).status).toBe(201);
    const again = await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'ACCOUNTANT' });
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('INVITATION_PENDING');
  });

  it('accepts the code within 5 minutes, then the invitee sets a name and password and signs in (US-01 3, 10)', async () => {
    const invitation = (await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;
    const verified = await verify('nina@example.com', lastCode('nina@example.com'));
    expect(verified.status).toBe(200);
    expect(typeof verified.body.completion).toBe('string');

    const done = await complete(verified.body.completion);
    expect(done.status).toBe(201);
    const account = await prisma.staffUser.findUniqueOrThrow({ where: { id: done.body.id } });
    expect(account).toMatchObject({ name: 'Nina New', email: 'nina@example.com', role: 'OFFICE_TEAM', revokedAt: null });
    expect(account.emailVerifiedAt).not.toBeNull();
    expect(await prisma.staffInvitation.findUniqueOrThrow({ where: { id: invitation.id } })).toMatchObject({ status: 'ACCEPTED', staffUserId: account.id });
    const session = await signIn('nina@example.com', 'a-good-password');
    expect(session.response.status).toBe(200);
    expect(session.response.body.role).toBe('OFFICE_TEAM');
  });

  it('activates a mobile invitation with a verified mobile number', async () => {
    await invite(asAdmin, { contact_kind: 'MOBILE', contact: '98765 43210', role: 'ACCOUNTANT' });
    const verified = await verify('98765-43210', lastCode('+919876543210'));
    expect(verified.status).toBe(200);
    const done = await complete(verified.body.completion);
    const account = await prisma.staffUser.findUniqueOrThrow({ where: { id: done.body.id } });
    expect(account).toMatchObject({ email: null, phoneNormalized: '+919876543210', role: 'ACCOUNTANT' });
    expect(account.phoneVerifiedAt).not.toBeNull();
  });

  it('refuses a code after 5 minutes (US-01 5)', async () => {
    const invitation = (await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;
    const challenge = await challengeOf(invitation.id);
    await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const response = await verify('nina@example.com', lastCode('nina@example.com'));
    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(GENERIC);
  });

  it('blocks a code on the third wrong attempt, and the right code is then refused (US-01 6)', async () => {
    await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' });
    const code = lastCode('nina@example.com');
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 3; i += 1) expect((await verify('nina@example.com', wrong)).status).toBe(400);
    expect((await verify('nina@example.com', code)).status).toBe(400);
  });

  it('refuses a resend within 2 minutes with the wait, then allows it and replaces the old code (US-01 7)', async () => {
    const invitation = (await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;
    const first = lastCode('nina@example.com');
    const early = await resend('nina@example.com');
    expect(early.status).toBe(429);
    expect(early.body.code).toBe('RESEND_COOLDOWN');
    expect(early.body.wait_seconds).toBeGreaterThan(100);

    const challenge = await challengeOf(invitation.id);
    await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { lastSentAt: new Date(Date.now() - 121_000) } });
    expect((await resend('nina@example.com')).status).toBe(202);
    const second = lastCode('nina@example.com');
    if (second !== first) expect((await verify('nina@example.com', first)).status).toBe(400);
    expect((await verify('nina@example.com', second)).status).toBe(200);
  });

  it('refuses the fourth resend and directs the invitee to an Administrator (US-01 8, 9)', async () => {
    const invitation = (await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;
    const challenge = await challengeOf(invitation.id);
    await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { sendCount: 4, lastSentAt: new Date(Date.now() - 121_000) } });
    const refused = await resend('nina@example.com');
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('RESEND_LIMIT');
    expect(refused.body.message).toMatch(/Administrator/);
  });

  it('refuses an invitation older than 7 days and directs the invitee to an Administrator (US-01 4)', async () => {
    const invitation = (await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;
    const code = lastCode('nina@example.com');
    await prisma.staffInvitation.update({ where: { id: invitation.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const response = await verify('nina@example.com', code);
    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/Administrator/);
  });

  it('issues a fresh invitation that replaces the old one, invalidating its code and starting a new 7 days (FR-008)', async () => {
    const old = (await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;
    const oldCode = lastCode('nina@example.com');
    const fresh = await asAdmin.client.post(`/api/staff/invitations/${old.id}/replace`);
    expect(fresh.status).toBe(201);
    expect(fresh.body).toMatchObject({ status: 'PENDING', contact_value: 'nina@example.com', role: 'OFFICE_TEAM' });
    expect(await prisma.staffInvitation.findUniqueOrThrow({ where: { id: old.id } })).toMatchObject({ status: 'REPLACED', replacedById: fresh.body.id });
    const newCode = lastCode('nina@example.com');
    if (newCode !== oldCode) expect((await verify('nina@example.com', oldCode)).status).toBe(400);
    expect((await verify('nina@example.com', newCode)).status).toBe(200);
  });

  it('revokes a pending invitation: its code stops working, and only pending invitations can be revoked (SET-22)', async () => {
    const invitation = (await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;
    const code = lastCode('nina@example.com');
    const revoked = await asAdmin.client.post(`/api/staff/invitations/${invitation.id}/revoke`);
    expect(revoked.status).toBe(200);
    expect(revoked.body.status).toBe('REVOKED');
    expect((await verify('nina@example.com', code)).status).toBe(400);
    expect((await asAdmin.client.post(`/api/staff/invitations/${invitation.id}/revoke`)).status).toBe(409);
    expect((await asAdmin.client.post(`/api/staff/invitations/${invitation.id}/replace`)).status).toBe(409);
  });

  it('uses a code and a completion once only (US-01 11)', async () => {
    await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' });
    const code = lastCode('nina@example.com');
    const verified = await verify('nina@example.com', code);
    expect((await verify('nina@example.com', code)).status).toBe(400);
    expect((await complete(verified.body.completion)).status).toBe(201);
    expect((await complete(verified.body.completion, 'Someone Else')).status).toBe(400);
    expect(await prisma.staffUser.count({ where: { email: 'nina@example.com' } })).toBe(1);
  });

  it('identifies the invitation by contact and code, with one generic answer that reveals no account (U2, FR-010)', async () => {
    await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' });
    const unknown = await verify('nobody@example.com', '123456');
    const existingAccount = await verify('admin@example.com', '123456');
    const wrongCode = await verify('nina@example.com', lastCode('nina@example.com') === '000000' ? '111111' : '000000');
    for (const response of [unknown, existingAccount, wrongCode]) {
      expect(response.status).toBe(400);
      expect(response.body).toEqual(unknown.body);
    }
    const resentUnknown = await resend('nobody@example.com');
    const resentAccount = await resend('admin@example.com');
    expect(resentUnknown.status).toBe(202);
    expect(resentAccount.body).toEqual(resentUnknown.body);
  });

  it('refuses the 11th invitation-code request for one contact within 15 minutes (G3)', async () => {
    for (let i = 0; i < 10; i += 1) expect((await resend('nobody@example.com')).status).toBe(202);
    const refused = await resend('nobody@example.com');
    expect(refused.status).toBe(429);
    expect(refused.body.code).toBe('TOO_MANY_ATTEMPTS');
  });

  it('refuses direct account creation and every invitation action by non-Administrators (SET-21, US-05 9, 12)', async () => {
    expect((await asAdmin.client.post('/api/staff').send({ name: 'X', email: 'x@example.com', role: 'OFFICE_TEAM', password: 'password1' })).status).toBe(404);
    const invitation = (await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;
    await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM' });
    const asOffice = await signIn('office@example.com');
    expect((await invite(asOffice, { contact_kind: 'EMAIL', contact: 'z@example.com', role: 'OFFICE_TEAM' })).status).toBe(403);
    expect((await asOffice.client.post(`/api/staff/invitations/${invitation.id}/replace`)).status).toBe(403);
    expect((await asOffice.client.post(`/api/staff/invitations/${invitation.id}/revoke`)).status).toBe(403);
    expect((await request(app).post('/api/staff/invitations').send({ contact_kind: 'EMAIL', contact: 'z@example.com', role: 'OFFICE_TEAM' })).status).toBe(401);
  });

  it('records invitation, replacement, revocation and activation in history without codes', async () => {
    const adminId = (await prisma.staffUser.findUniqueOrThrow({ where: { email: 'admin@example.com' } })).id;
    const first = (await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;
    const second = (await asAdmin.client.post(`/api/staff/invitations/${first.id}/replace`)).body;
    const code = lastCode('nina@example.com');
    const done = await complete((await verify('nina@example.com', code)).body.completion);
    const other = (await invite(asAdmin, { contact_kind: 'EMAIL', contact: 'omar@example.com', role: 'ACCOUNTANT' })).body;
    await asAdmin.client.post(`/api/staff/invitations/${other.id}/revoke`);

    // T048 (approved 2026-12-02): invitation events are on the invitation itself, never on an Administrator's account.
    expect(await prisma.historyEntry.count({ where: { staffUserId: adminId } })).toBe(0);
    const actions = async (invitationId: string) =>
      (await prisma.historyEntry.findMany({ where: { staffInvitationId: invitationId }, orderBy: { createdAt: 'asc' } })).map((entry) => ({ action: entry.action, by: entry.createdById, details: entry.details }));
    expect(await actions(first.id)).toEqual([
      { action: 'INVITED', by: adminId, details: { contact_kind: 'EMAIL', contact_value: 'nina@example.com', role: 'OFFICE_TEAM' } },
      { action: 'INVITATION_REPLACED', by: adminId, details: { contact_kind: 'EMAIL', contact_value: 'nina@example.com', role: 'OFFICE_TEAM', replaced_by: second.id } },
    ]);
    expect((await actions(second.id)).map((entry) => entry.action)).toEqual(['INVITED']);
    expect((await actions(other.id)).map((entry) => entry.action)).toEqual(['INVITED', 'INVITATION_REVOKED']);
    const activated = await prisma.historyEntry.findFirstOrThrow({ where: { staffUserId: done.body.id } });
    expect(activated).toMatchObject({ action: 'ACTIVATED', createdById: done.body.id, details: { invitation_id: second.id } });
    for (const entry of await prisma.historyEntry.findMany()) expect(JSON.stringify(entry)).not.toContain(code);
  });
});
