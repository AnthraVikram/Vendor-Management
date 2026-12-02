import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { sentMessages } from '../../src/lib/delivery';
import { createUser, lastCode, resetDatabase, resetFileStorage, signIn } from '../helpers';
import { jpegBuffer, paddedBuffer, pdfBuffer, pngBuffer } from '../fixtures/files';

// VM-001 US-04 (T024): FR-025 to FR-034.
type Session = Awaited<ReturnType<typeof signIn>>;

describe('my staff profile (US-04)', () => {
  let me: Session;
  let myId: string;
  beforeEach(async () => {
    await resetDatabase();
    resetFileStorage();
    myId = (await createUser({ email: 'asha@example.com', name: 'Asha', role: 'OFFICE_TEAM' })).id;
    me = await signIn('asha@example.com');
  });

  it('edits only my own name, keeping my identity, role and history attribution (US-04 1, 10, 11; FR-033)', async () => {
    const before = await prisma.staffUser.findUniqueOrThrow({ where: { id: myId } });
    const saved = await me.client.patch('/api/auth/profile').send({ name: 'Asha Rao' });
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({ id: myId, name: 'Asha Rao', role: 'OFFICE_TEAM' });
    const after = await prisma.staffUser.findUniqueOrThrow({ where: { id: myId } });
    expect(after).toMatchObject({ id: before.id, role: before.role, email: before.email, createdById: before.createdById, createdAt: before.createdAt });
    expect((await me.client.patch('/api/auth/profile').send({ name: '  ' })).status).toBe(400);
    expect((await me.client.patch('/api/auth/profile').send({ name: 'X', role: 'ADMINISTRATOR' })).status).toBe(400);
    const entry = await prisma.historyEntry.findFirstOrThrow({ where: { staffUserId: myId, action: 'PROFILE_EDITED' } });
    expect(entry).toMatchObject({ createdById: myId, changes: { name: { from: 'Asha', to: 'Asha Rao' } } });
  });

  it('makes a new email active only after its code, keeping the old one until then (US-04 6, 8; FR-028, FR-030)', async () => {
    expect((await me.client.post('/api/auth/contacts').send({ kind: 'EMAIL', value: 'Asha.Rao@example.com' })).status).toBe(202);
    expect(sentMessages()).toEqual([expect.objectContaining({ channel: 'EMAIL', to: 'asha.rao@example.com', purpose: 'CONTACT_VERIFICATION' })]);
    expect((await prisma.staffUser.findUniqueOrThrow({ where: { id: myId } })).email).toBe('asha@example.com');
    expect((await signIn('asha.rao@example.com')).response.status).toBe(401);

    const verified = await me.client.post('/api/auth/contacts/verify').send({ code: lastCode('asha.rao@example.com') });
    expect(verified.status).toBe(200);
    expect(verified.body.contacts).toMatchObject({ email: 'asha.rao@example.com', email_verified: true });
    expect((await signIn('asha.rao@example.com')).response.status).toBe(200);
    expect((await signIn('asha@example.com')).response.status).toBe(401);
  });

  it('adds a phone that becomes a sign-in contact only after its code (US-04 7; FR-029)', async () => {
    expect((await me.client.post('/api/auth/contacts').send({ kind: 'MOBILE', value: '98765 43210' })).status).toBe(202);
    expect((await signIn('9876543210')).response.status).toBe(401);
    const wrong = lastCode('+919876543210') === '000000' ? '111111' : '000000';
    expect((await me.client.post('/api/auth/contacts/verify').send({ code: wrong })).status).toBe(400);
    expect((await me.client.post('/api/auth/contacts/verify').send({ code: lastCode('+919876543210') })).status).toBe(200);
    expect((await signIn('9876543210')).response.status).toBe(200);
    expect((await signIn('asha@example.com')).response.status).toBe(200);
  });

  it('refuses a contact held by another staff account, verified or not (US-04 9; FR-031)', async () => {
    await createUser({ email: 'omar@example.com', phone: '91111 22222' });
    await createUser({ email: 'legacy@example.com', verified: false, phone: '92222 33333' });
    for (const [kind, value] of [['EMAIL', 'OMAR@example.com'], ['MOBILE', '+91 91111 22222'], ['EMAIL', 'legacy@example.com'], ['MOBILE', '9222233333']]) {
      const refused = await me.client.post('/api/auth/contacts').send({ kind, value });
      expect(refused.status).toBe(409);
      expect(refused.body.code).toBe('CONTACT_UNAVAILABLE');
    }
    expect(sentMessages()).toEqual([]);
  });

  it('keeps at least one verified contact: no route empties both, and an invalid contact is refused (US-04 5, 8; FR-026)', async () => {
    expect((await me.client.post('/api/auth/contacts').send({ kind: 'EMAIL', value: '' })).status).toBe(400);
    expect((await me.client.post('/api/auth/contacts').send({ kind: 'MOBILE', value: '123' })).status).toBe(400);
    expect((await me.client.patch('/api/auth/profile').send({ name: 'Asha', email: null })).status).toBe(400);
    expect((await me.client.delete('/api/auth/contacts')).status).toBe(404);
    const after = await prisma.staffUser.findUniqueOrThrow({ where: { id: myId } });
    expect(after.emailVerifiedAt).not.toBeNull();
  });

  it('uploads, replaces and removes my picture; others see it only when signed in; no picture means the default avatar (US-04 2 to 4; FR-032)', async () => {
    expect((await me.client.get('/api/auth/me')).body.picture_url).toBeNull();
    const png = await me.client.put('/api/auth/picture').attach('file', pngBuffer(), 'me.png');
    expect(png.status).toBe(200);
    expect(png.body.picture_url).toBe(`/api/auth/picture/${myId}`);

    await createUser({ email: 'omar@example.com' });
    const other = await signIn('omar@example.com');
    const seen = await other.client.get(`/api/auth/picture/${myId}`);
    expect(seen.status).toBe(200);
    expect(seen.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(seen.body as Buffer, pngBuffer())).toBe(0);

    expect((await me.client.put('/api/auth/picture').attach('file', jpegBuffer(), 'me.jpg')).status).toBe(200);
    expect((await other.client.get(`/api/auth/picture/${myId}`)).headers['content-type']).toBe('image/jpeg');

    expect((await me.client.delete('/api/auth/picture')).status).toBe(204);
    expect((await me.client.get('/api/auth/me')).body.picture_url).toBeNull();
    expect((await other.client.get(`/api/auth/picture/${myId}`)).status).toBe(404);
    const actions = (await prisma.historyEntry.findMany({ where: { staffUserId: myId }, orderBy: { createdAt: 'asc' } })).map((entry) => entry.details);
    expect(actions).toEqual([{ picture: 'ADDED' }, { picture: 'REPLACED' }, { picture: 'REMOVED' }]);
  });

  it('refuses a picture that is not a JPG or PNG, whose content does not match, or that is over 2 MB (FR-032)', async () => {
    const pdf = await me.client.put('/api/auth/picture').attach('file', pdfBuffer(), 'me.pdf');
    expect(pdf.status).toBe(400);
    expect(pdf.body.fields.file).toMatch(/JPG or PNG/);
    const fake = await me.client.put('/api/auth/picture').attach('file', pdfBuffer(), 'me.png');
    expect(fake.status).toBe(400);
    expect(fake.body.fields.file).toMatch(/does not match/);
    const big = await me.client.put('/api/auth/picture').attach('file', Buffer.concat([pngBuffer(), paddedBuffer(2 * 1024 * 1024)]), 'big.png');
    expect(big.status).toBe(400);
    expect(big.body.fields.file).toMatch(/2 MB/);
    expect((await me.client.get('/api/auth/me')).body.picture_url).toBeNull();
  });

  it('never shows a picture to a signed-out request', async () => {
    await me.client.put('/api/auth/picture').attach('file', pngBuffer(), 'me.png');
    const { default: request } = await import('supertest');
    const { app } = await import('../helpers');
    expect((await request(app).get(`/api/auth/picture/${myId}`)).status).toBe(401);
  });
});
