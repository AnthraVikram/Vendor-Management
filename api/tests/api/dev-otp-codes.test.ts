import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { resetConfigForTests } from '../../src/config';
import { clearSentMessages, deliver } from '../../src/lib/delivery';
import { isLoopbackAddress } from '../../src/modules/dev/routes';
import { app, createUser, resetDatabase, signIn } from '../helpers';

// VM-001 T049 (approved 2026-12-02): a development-only way to read the codes the `test` delivery mode records. It
// exists only in `test` mode, which note P1 forbids in production or when hosted, and answers only the local machine.
describe('development code reader (T049)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetConfigForTests();
  });

  it('lists the recorded codes, newest first, uncached, without signing in', async () => {
    await createUser({ email: 'admin@example.com' });
    const asAdmin = await signIn('admin@example.com');
    await asAdmin.client.post('/api/staff/invitations').send({ contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' });
    await asAdmin.client.post('/api/staff/invitations').send({ contact_kind: 'MOBILE', contact: '98765 43210', role: 'OFFICE_TEAM' });
    const response = await request(app).get('/api/dev/otp-codes');
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.codes.map((entry: { to: string }) => entry.to)).toEqual(['+919876543210', 'nina@example.com']);
    expect(response.body.codes[0]).toEqual({ channel: 'SMS', to: '+919876543210', purpose: 'INVITATION', code: expect.stringMatching(/^\d{6}$/), sent_at: expect.any(String) });
  });

  it('keeps only the last 50 messages', async () => {
    clearSentMessages();
    for (let i = 0; i < 55; i += 1) await deliver({ channel: 'EMAIL', to: `p${i}@example.com`, purpose: 'RECOVERY', code: String(100000 + i) }, { OTP_DELIVERY_MODE: 'test' });
    const codes = (await request(app).get('/api/dev/otp-codes')).body.codes as { to: string }[];
    expect(codes).toHaveLength(50);
    expect(codes[0].to).toBe('p54@example.com');
    expect(codes[49].to).toBe('p5@example.com');
  });

  it('does not exist when codes are really sent (provider mode)', async () => {
    const before = process.env;
    try {
      process.env = { ...before, OTP_DELIVERY_MODE: 'provider', OTP_EMAIL_PROVIDER_URL: 'https://email.example.test/send', OTP_EMAIL_PROVIDER_KEY: 'k', OTP_SMS_PROVIDER_URL: 'https://sms.example.test/send', OTP_SMS_PROVIDER_KEY: 'k' };
      resetConfigForTests();
      expect((await request(createApp()).get('/api/dev/otp-codes')).status).toBe(401);
    } finally {
      process.env = before;
    }
  });

  it('answers only the local machine', () => {
    for (const local of ['127.0.0.1', '::1', '::ffff:127.0.0.1']) expect(isLoopbackAddress(local)).toBe(true);
    for (const remote of ['10.0.0.5', '192.168.1.20', '::ffff:10.0.0.5', '2001:db8::1', '127.0.0.1.example.com', '', undefined]) expect(isLoopbackAddress(remote)).toBe(false);
  });

  it('never writes a code to the log', async () => {
    const logged: string[] = [];
    for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
        logged.push(args.map(String).join(' '));
      });
    }
    await deliver({ channel: 'EMAIL', to: 'nina@example.com', purpose: 'INVITATION', code: '246802' }, { OTP_DELIVERY_MODE: 'test' });
    await request(app).get('/api/dev/otp-codes');
    expect(logged.join('\n')).not.toContain('246802');
  });
});
