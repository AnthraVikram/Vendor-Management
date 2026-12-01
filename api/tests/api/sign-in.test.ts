import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { SIGN_IN_FAILURE_MESSAGE } from '../../src/lib/sign-in-message';
import { resetThrottlesForTests } from '../../src/lib/throttle';
import { app, createUser, resetDatabase, signIn } from '../helpers';

// VM-001 US-02 (T016): FR-011 to FR-017 and FR-071. Kept beside auth.test.ts, which holds the Feature 001 cases.
describe('sign-in with a verified email or mobile (US-02)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('signs in by verified email or verified mobile, in any spacing, with the assigned role (US-02 1)', async () => {
    await createUser({ email: 'asha@example.com', phone: '98765 43210', role: 'ACCOUNTANT' });
    for (const identifier of ['asha@example.com', ' ASHA@example.com ', '9876543210', '+91 98765-43210']) {
      const { response } = await signIn(identifier);
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ role: 'ACCOUNTANT', mode: 'ACTIVE' });
    }
  });

  it('refuses an unverified email or mobile once the account has a verified contact (FR-011)', async () => {
    const user = await createUser({ email: 'asha@example.com', phone: '98765 43210' });
    await prisma.staffUser.update({ where: { id: user.id }, data: { emailVerifiedAt: null } });
    expect((await signIn('asha@example.com')).response.status).toBe(401);
    expect((await signIn('9876543210')).response.status).toBe(200);
    await prisma.staffUser.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date(), phoneVerifiedAt: null } });
    expect((await signIn('9876543210')).response.status).toBe(401);
  });

  it('gives one refusal for an unknown identifier, a wrong password and a revoked account, revealing nothing (US-02 2, FR-013, FR-071)', async () => {
    await createUser({ email: 'asha@example.com' });
    await createUser({ email: 'gone@example.com', revoked: true });
    const bodies = [
      (await signIn('nobody@example.com')).response,
      (await signIn('9999999999')).response,
      (await signIn('asha@example.com', 'wrong-password')).response,
      (await signIn('gone@example.com')).response,
      (await signIn('not an identifier')).response,
    ];
    for (const response of bodies) {
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: SIGN_IN_FAILURE_MESSAGE });
    }
  });

  it('refuses the 11th attempt for one identifier and address within 15 minutes, without revealing the account, and clears on success (US-02 3)', async () => {
    await createUser({ email: 'asha@example.com' });
    for (let i = 0; i < 9; i += 1) expect((await signIn('asha@example.com', 'wrong-password')).response.status).toBe(401);
    expect((await signIn('asha@example.com')).response.status).toBe(200);
    for (let i = 0; i < 10; i += 1) expect((await signIn('asha@example.com', 'wrong-password')).response.status).toBe(401);
    const known = (await signIn('asha@example.com')).response;
    for (let i = 0; i < 10; i += 1) await signIn('nobody@example.com', 'wrong-password');
    const unknown = (await signIn('nobody@example.com')).response;
    for (const response of [known, unknown]) {
      expect(response.status).toBe(429);
      expect(response.body.code).toBe('TOO_MANY_ATTEMPTS');
    }
    expect(known.body).toEqual(unknown.body);
  });

  it('ends a session after 7 days and on sign-out (US-02 6, 7)', async () => {
    await createUser({ email: 'asha@example.com' });
    const session = await signIn('asha@example.com');
    const stored = await prisma.session.findFirstOrThrow();
    const days = (stored.expiresAt.getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.99);
    expect(days).toBeLessThanOrEqual(7);
    expect(session.response.headers['set-cookie'][0]).toMatch(/HttpOnly/);
    expect(session.response.headers['set-cookie'][0]).toMatch(/Max-Age=604800/);
    await prisma.session.update({ where: { id: stored.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await session.client.get('/api/auth/me')).status).toBe(401);

    const again = await signIn('asha@example.com');
    expect((await again.client.post('/api/auth/logout')).status).toBe(200);
    expect((await again.client.get('/api/vendors')).status).toBe(401);
  });

  it('never returns a password hash, code or session secret (FR-017)', async () => {
    await createUser({ email: 'asha@example.com' });
    const { client, response } = await signIn('asha@example.com');
    const me = await client.get('/api/auth/me');
    for (const body of [response.body, me.body]) expect(JSON.stringify(body)).not.toMatch(/password|hash|\$2[aby]\$|secret|code_hmac/i);
  });

  it('takes no materially different time for an unknown identifier and a wrong password (FR-015, research R-03)', async () => {
    await createUser({ email: 'asha@example.com' });
    // The throttle is cleared before each request, so every request does the full password comparison.
    const time = async (identifier: string) => {
      resetThrottlesForTests();
      const start = process.hrtime.bigint();
      await request(app).post('/api/auth/login').send({ email: identifier, password: 'wrong-password' });
      return Number(process.hrtime.bigint() - start) / 1e6;
    };
    for (let i = 0; i < 3; i += 1) {
      await time('asha@example.com');
      await time('nobody@example.com');
    }
    const known: number[] = [];
    const unknown: number[] = [];
    // Interleaved, after warm-up, and compared by median, so one slow request cannot decide the result.
    for (let i = 0; i < 20; i += 1) {
      known.push(await time('asha@example.com'));
      unknown.push(await time('nobody@example.com'));
    }
    const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
    expect(Math.abs(median(known) - median(unknown))).toBeLessThan(50);
  });
});
