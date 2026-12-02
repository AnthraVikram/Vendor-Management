import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { sentMessages } from '../../src/lib/delivery';
import { stampCreate } from '../../src/lib/audit';
import { signSession, SESSION_COOKIE } from '../../src/middleware/session';
import { loadConfig } from '../../src/config';
import request from 'supertest';
import { app, createUser, lastCode, resetDatabase, signIn } from '../helpers';

// VM-001 T019: existing staff move to verified contacts (SET-14, spec section 15.1 items 1 to 7; research R-07).
describe('existing staff transition (SET-14)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('signs in with the existing email and password, no forced reset, and holds every page until a contact is verified (items 1, 2, 7)', async () => {
    const legacy = await createUser({ email: 'omar@example.com', role: 'OFFICE_TEAM', verified: false, name: 'Omar Office' });
    const { client, response } = await signIn('omar@example.com', 'password1');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: legacy.id, role: 'OFFICE_TEAM', mode: 'VERIFICATION_REQUIRED' });

    const me = await client.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({ mode: 'VERIFICATION_REQUIRED', contacts: { email: 'omar@example.com', email_verified: false } });
    for (const path of ['/api/vendors', '/api/projects', '/api/dashboard', '/api/history?vendor_id=00000000-0000-0000-0000-000000000000']) {
      const held = await client.get(path);
      expect(held.status).toBe(403);
      expect(held.body.code).toBe('VERIFICATION_REQUIRED');
      expect(held.body.message).toMatch(/Verify your email address or mobile number to continue/);
    }
    expect((await client.patch('/api/auth/profile').send({ name: 'X' })).status).toBe(403);
  });

  it('sends the code to the existing email, and after verification the account works normally with the same identity (items 2, 3)', async () => {
    const legacy = await createUser({ email: 'omar@example.com', role: 'OFFICE_TEAM', verified: false, name: 'Omar Office' });
    const before = await prisma.staffUser.findUniqueOrThrow({ where: { id: legacy.id } });
    const { client } = await signIn('omar@example.com');

    const sent = await client.post('/api/auth/contacts').send({ kind: 'EMAIL' });
    expect(sent.status).toBe(202);
    expect(sentMessages()).toEqual([expect.objectContaining({ to: 'omar@example.com', purpose: 'CONTACT_VERIFICATION' })]);
    const verified = await client.post('/api/auth/contacts/verify').send({ code: lastCode('omar@example.com') });
    expect(verified.status).toBe(200);
    expect(verified.body.mode).toBe('ACTIVE');
    expect((await client.get('/api/vendors')).status).toBe(200);

    const after = await prisma.staffUser.findUniqueOrThrow({ where: { id: legacy.id } });
    expect(after).toMatchObject({ id: before.id, name: before.name, role: before.role, email: before.email, passwordHash: before.passwordHash, createdById: before.createdById });
    expect(after.emailVerifiedAt).not.toBeNull();
    expect((await signIn('omar@example.com', 'password1')).response.body.mode).toBe('ACTIVE');
  });

  it('holds a session opened before the upgrade at verification too (item 2, data model notes)', async () => {
    const legacy = await createUser({ email: 'omar@example.com', verified: false });
    const session = await prisma.session.create({ data: { id: randomUUID(), staffUserId: legacy.id, expiresAt: new Date(Date.now() + 86_400_000), ...stampCreate(legacy.id) } });
    const cookie = `${SESSION_COOKIE}=${signSession(session.id, loadConfig().SESSION_SECRET)}`;
    expect((await request(app).get('/api/vendors').set('Cookie', cookie)).status).toBe(403);
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).body.mode).toBe('VERIFICATION_REQUIRED');
  });

  it('never lets an account in through an unverified contact it shares with another account; an Administrator must correct it (item 5)', async () => {
    await createUser({ email: 'admin@example.com' });
    const first = await createUser({ email: 'first@example.com', verified: false, phone: '98765 43210' });
    await createUser({ email: 'second@example.com', verified: false, phone: '+91 98765-43210' });
    await prisma.staffUser.updateMany({ data: { contactReviewRequired: true }, where: { phoneNormalized: '+919876543210' } });
    expect((await signIn('9876543210')).response.status).toBe(401);

    const { client } = await signIn('first@example.com');
    const refused = await client.post('/api/auth/contacts').send({ kind: 'MOBILE' });
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('CONTACT_UNAVAILABLE');
    expect(await prisma.staffUser.count()).toBe(3);
    expect((await prisma.staffUser.findUniqueOrThrow({ where: { id: first.id } })).phoneVerifiedAt).toBeNull();

    const asAdmin = await signIn('admin@example.com');
    const listed = (await asAdmin.client.get('/api/staff')).body;
    expect(listed.needs_attention).toContain(first.id);
    expect(listed.accounts.find((account: { id: string }) => account.id === first.id).marks).toEqual(['AWAITING_VERIFICATION', 'REQUIRES_CONTACT_CORRECTION']);
  });

  it('sends a revoked account no verification request and does not let it sign in (item 6)', async () => {
    await createUser({ email: 'gone@example.com', verified: false, revoked: true });
    expect((await signIn('gone@example.com')).response.status).toBe(401);
    expect(sentMessages()).toEqual([]);
  });

  it('lists active accounts awaiting verification until each is resolved (item 7)', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    const waiting = await createUser({ email: 'omar@example.com', verified: false, actorId: admin.id });
    await createUser({ email: 'gone@example.com', verified: false, revoked: true, actorId: admin.id });
    const asAdmin = await signIn('admin@example.com');
    expect((await asAdmin.client.get('/api/staff')).body.needs_attention).toEqual([waiting.id]);

    const { client } = await signIn('omar@example.com');
    await client.post('/api/auth/contacts').send({ kind: 'EMAIL' });
    await client.post('/api/auth/contacts/verify').send({ code: lastCode('omar@example.com') });
    expect((await asAdmin.client.get('/api/staff')).body.needs_attention).toEqual([]);
  });
});
