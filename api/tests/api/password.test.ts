import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { sentMessages } from '../../src/lib/delivery';
import { app, createUser, lastCode, resetDatabase, signIn } from '../helpers';

// VM-001 US-03 (T021): FR-018 to FR-022 and FR-072; note G3.
const recover = (identifier: string) => request(app).post('/api/auth/recovery').send({ identifier });
const recoverVerify = (identifier: string, code: string) => request(app).post('/api/auth/recovery/verify').send({ identifier, code });
const recoverResend = (identifier: string) => request(app).post('/api/auth/recovery/resend').send({ identifier });
const recoverComplete = (completion: string, new_password = 'a-new-password') => request(app).post('/api/auth/recovery/complete').send({ completion, new_password });

describe('changing and recovering a password (US-03)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('needs the current password to change one\'s own; this session stays and every other one ends (US-03 1, FR-018)', async () => {
    await createUser({ email: 'asha@example.com' });
    const one = await signIn('asha@example.com');
    const two = await signIn('asha@example.com');
    const wrong = await one.client.post('/api/auth/password').send({ current_password: 'nope', new_password: 'a-new-password' });
    expect(wrong.status).toBe(400);
    expect(wrong.body.fields.current_password).toBeTruthy();
    const short = await one.client.post('/api/auth/password').send({ current_password: 'password1', new_password: 'short' });
    expect(short.status).toBe(400);
    expect(short.body.fields.new_password).toBeTruthy();

    expect((await one.client.post('/api/auth/password').send({ current_password: 'password1', new_password: 'a-new-password' })).status).toBe(200);
    expect((await one.client.get('/api/auth/me')).status).toBe(200);
    expect((await two.client.get('/api/auth/me')).status).toBe(401);
    expect((await signIn('asha@example.com', 'a-new-password')).response.status).toBe(200);
  });

  it('recovers by a verified email or mobile with a code, then ends every session (US-03 2 to 5, FR-019 to FR-021)', async () => {
    const user = await createUser({ email: 'asha@example.com', phone: '98765 43210' });
    const old = await signIn('asha@example.com');
    for (const [identifier, to] of [['asha@example.com', 'asha@example.com'], ['98765 43210', '+919876543210']]) {
      expect((await recover(identifier)).status).toBe(202);
      const verified = await recoverVerify(identifier, lastCode(to));
      expect(verified.status).toBe(200);
      expect((await recoverComplete(verified.body.completion, `new-password-${to.length}`)).status).toBe(200);
      expect((await recoverComplete(verified.body.completion, 'again-password')).status).toBe(400);
    }
    expect(sentMessages().map((message) => message.channel)).toEqual(['EMAIL', 'SMS']);
    expect((await old.client.get('/api/auth/me')).status).toBe(401);
    expect((await signIn('asha@example.com', `new-password-${'+919876543210'.length}`)).response.status).toBe(200);
    const history = await prisma.historyEntry.findMany({ where: { staffUserId: user.id, action: 'PASSWORD_RESET' } });
    expect(history).toHaveLength(2);
    for (const entry of history) expect(JSON.stringify(entry)).not.toMatch(/new-password/);
  });

  it('applies the invitation code rules to recovery codes (US-03 3, FR-020)', async () => {
    await createUser({ email: 'asha@example.com' });
    await recover('asha@example.com');
    const code = lastCode('asha@example.com');
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 3; i += 1) expect((await recoverVerify('asha@example.com', wrong)).status).toBe(400);
    expect((await recoverVerify('asha@example.com', code)).status).toBe(400);

    await recover('asha@example.com');
    const challenge = await prisma.otpChallenge.findFirstOrThrow({ where: { purpose: 'RECOVERY', invalidatedAt: null } });
    await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await recoverVerify('asha@example.com', lastCode('asha@example.com'))).status).toBe(400);

    await recover('asha@example.com');
    const before = sentMessages().length;
    expect((await recoverResend('asha@example.com')).status).toBe(202);
    expect(sentMessages()).toHaveLength(before);
    const live = await prisma.otpChallenge.findFirstOrThrow({ where: { purpose: 'RECOVERY', invalidatedAt: null } });
    await prisma.otpChallenge.update({ where: { id: live.id }, data: { sendCount: 4, lastSentAt: new Date(Date.now() - 121_000) } });
    expect((await recoverResend('asha@example.com')).status).toBe(202);
    expect(sentMessages()).toHaveLength(before);
  });

  it('answers every recovery request the same way, revealing no account (US-03 7, FR-010)', async () => {
    await createUser({ email: 'asha@example.com' });
    await createUser({ email: 'legacy@example.com', verified: false });
    await createUser({ email: 'gone@example.com', revoked: true });
    const answers = [];
    for (const identifier of ['asha@example.com', 'nobody@example.com', 'legacy@example.com', 'gone@example.com', 'nonsense']) {
      answers.push(await recover(identifier));
      answers.push(await recoverResend(identifier));
    }
    for (const answer of answers) {
      expect(answer.status).toBe(202);
      expect(answer.body).toEqual(answers[0].body);
    }
    expect(sentMessages().map((message) => message.to)).toEqual(['asha@example.com']);
    expect((await recoverVerify('nobody@example.com', '123456')).body).toEqual((await recoverVerify('asha@example.com', '000001')).body);
  });

  it('refuses the 11th recovery request for one identifier within 15 minutes (G3)', async () => {
    for (let i = 0; i < 10; i += 1) expect((await recover('nobody@example.com')).status).toBe(202);
    const refused = await recover('nobody@example.com');
    expect(refused.status).toBe(429);
    expect(refused.body.code).toBe('TOO_MANY_ATTEMPTS');
  });

  it('lets an Administrator reset another person\'s password, ending their sessions, but not their own (US-03 6, FR-022)', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', actorId: admin.id });
    const asAdmin = await signIn('admin@example.com');
    const asOffice = await signIn('office@example.com');
    expect((await asAdmin.client.patch(`/api/staff/${office.id}`).send({ password: 'reset-password' })).status).toBe(200);
    expect((await asOffice.client.get('/api/auth/me')).status).toBe(401);
    expect((await signIn('office@example.com', 'reset-password')).response.status).toBe(200);
    const entry = await prisma.historyEntry.findFirstOrThrow({ where: { staffUserId: office.id, action: 'PASSWORD_RESET' } });
    expect(entry).toMatchObject({ createdById: admin.id, details: { by: 'ADMINISTRATOR' } });

    const own = await asAdmin.client.patch(`/api/staff/${admin.id}`).send({ password: 'own-new-password' });
    expect(own.status).toBe(403);
    expect(own.body.code).toBe('OWN_PASSWORD');
    expect((await signIn('admin@example.com', 'password1')).response.status).toBe(200);
  });

  it('after an emergency reset, allows only the password change until it is made with the temporary password (FR-072)', async () => {
    await createUser({ email: 'admin@example.com', password: 'temporary-pass', mustChangePassword: true });
    const { client, response } = await signIn('admin@example.com', 'temporary-pass');
    expect(response.body.mode).toBe('PASSWORD_CHANGE_REQUIRED');
    const held = await client.get('/api/vendors');
    expect(held.status).toBe(403);
    expect(held.body.code).toBe('PASSWORD_CHANGE_REQUIRED');
    expect((await client.get('/api/auth/me')).body.mode).toBe('PASSWORD_CHANGE_REQUIRED');

    expect((await client.post('/api/auth/password').send({ current_password: 'wrong', new_password: 'a-new-password' })).status).toBe(400);
    expect((await client.get('/api/vendors')).status).toBe(403);
    expect((await client.post('/api/auth/password').send({ current_password: 'temporary-pass', new_password: 'a-new-password' })).status).toBe(200);
    expect((await client.get('/api/vendors')).status).toBe(200);
    expect((await prisma.staffUser.findFirstOrThrow({ where: { email: 'admin@example.com' } })).mustChangePassword).toBe(false);
  });
});
